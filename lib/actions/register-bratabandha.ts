"use server";

import { createHash } from "node:crypto";
import { render } from "@react-email/render";
import {
  bratabandhaRegistrationSchema,
  BratabandhaRegistration,
  ceremonyCounts,
} from "@/lib/validation/bratabandha-registration";
import { normalizePhone, normalizeEmail } from "@/lib/validation/contact";
import { domainAcceptsMail } from "@/lib/validation/email-domain";
import { supabase } from "@/lib/supabase/client";
import { BratabandhaConfirmationEmail } from "@/lib/emails/bratabandha-confirmation";
import { sendEmail } from "@/lib/emails/send";
import { CONSENT_TEXT, CONSENT_VERSION } from "@/lib/legal/org";
import {
  BRATABANDHA_STRIPE_LABEL,
  CEREMONY_LABEL,
  packageCents,
} from "@/lib/constants/bratabandha";
import { getStripe, siteUrl } from "@/lib/payments/stripe";

/**
 * Ihi / Ketaa Pooja registration. Same shape as registerMhaPuja: Stripe
 * session first, then the row via the SECURITY DEFINER function, and the
 * amount is computed here from the participants, never taken from the browser.
 */

const ALREADY_REGISTERED =
  "This email is already registered for Ihi & Ketaa Pooja. Need to make changes? Contact us.";

function registrationCode(submissionId?: string): string {
  const year = new Date().getFullYear();
  if (!submissionId) {
    return `IKP-${year}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  }
  // Same submission → same code, so a double submit collides instead of duplicating.
  const digest = createHash("sha256").update(submissionId).digest("base64url");
  return `IKP-${year}-${digest.replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase()}`;
}

/** "1 Ihi Pooja, 1 Ketaa Pooja (Brata-Bandha)" */
function describePackage(ihi: number, ketaa: number): string {
  const parts: string[] = [];
  if (ihi > 0) parts.push(`${ihi} ${CEREMONY_LABEL.ihi}`);
  if (ketaa > 0) parts.push(`${ketaa} ${CEREMONY_LABEL.ketaa}`);
  return parts.join(", ");
}

export type BratabandhaRegisterResult = {
  success: boolean;
  registrationCode?: string;
  checkoutUrl?: string;
  chargedCents?: number;
  alreadyRegistered?: boolean;
  error?: string;
};

export async function registerBratabandha(
  input: BratabandhaRegistration & { submissionId?: string },
): Promise<BratabandhaRegisterResult> {
  try {
    const validated = bratabandhaRegistrationSchema.parse(input);
    const email = normalizeEmail(validated.email ?? "");

    const { data: existing } = await supabase
      .from("bratabandha_registrations")
      .select("id", { count: "exact", head: true })
      .eq("email", email);
    if (existing && existing.length > 0) return { success: false, error: ALREADY_REGISTERED };

    if (!(await domainAcceptsMail(email))) {
      return {
        success: false,
        error: "We could not find that email domain. Please check the address and try again.",
      };
    }

    const participants = validated.participants.map((p) => ({ name: p.name.trim(), ceremony: p.ceremony }));
    const { ihi, ketaa } = ceremonyCounts(participants);
    const chargedCents = packageCents(ihi, ketaa);
    if (!chargedCents) {
      return { success: false, error: "This combination has no listed price. Please contact the organizers." };
    }

    const code = registrationCode(input.submissionId);
    const session = await createCheckout({
      code,
      email,
      participants,
      ihi,
      ketaa,
      chargedCents,
    });
    if (!session?.url) {
      return {
        success: false,
        error:
          "We could not reach the payment provider. Please try again in a moment, " +
          "or contact us if this keeps happening.",
      };
    }

    const phone = normalizePhone(validated.phone ?? "");
    const { error } = await supabase.rpc("create_bratabandha_registration", {
      payload: {
        registration_code: code,
        submission_id: input.submissionId ?? null,
        full_name: validated.fullName ?? "",
        phone: phone.length === 10 ? `+1${phone}` : phone,
        email,
        participants,
        guest_count: validated.guestCount,
        charged_cents: chargedCents,
        stripe_session_id: session.id,
        payment_status: "pending",
        consent_given: validated.consentGiven === true,
        consent_text: CONSENT_TEXT,
        consent_version: CONSENT_VERSION,
        consent_at: new Date().toISOString(),
      },
    });

    if (error?.code === "23505") {
      await expireSession(session.id);
      if (error.message?.toLowerCase().includes("email")) return { success: false, error: ALREADY_REGISTERED };
      return { success: true, alreadyRegistered: true, registrationCode: code, chargedCents };
    }
    if (error) {
      console.error("Supabase error (Ihi/Ketaa Pooja):", error);
      await expireSession(session.id);
      if (error.code === "PGRST205") {
        return { success: false, error: "Database not initialized. Run the SQL migrations in Supabase." };
      }
      return { success: false, error: `Failed to save registration: ${error.message}` };
    }

    await sendPendingConfirmation({
      name: validated.fullName ?? "",
      email,
      code,
      participants,
      guestCount: validated.guestCount,
      chargedCents,
    });

    return { success: true, registrationCode: code, checkoutUrl: session.url, chargedCents };
  } catch (error) {
    console.error("Ihi/Ketaa Pooja registration error:", error);
    return { success: false, error: "Something went wrong. Please try again." };
  }
}

async function createCheckout(args: {
  code: string;
  email: string;
  participants: { name: string; ceremony: "ihi" | "ketaa" }[];
  ihi: number;
  ketaa: number;
  chargedCents: number;
}): Promise<{ id: string; url?: string } | undefined> {
  const stripe = getStripe();
  if (!stripe) {
    console.error("STRIPE_SECRET_KEY is not set; cannot take Ihi/Ketaa Pooja payments");
    return undefined;
  }

  try {
    const base = siteUrl();
    const pkg = describePackage(args.ihi, args.ketaa);
    const names = args.participants.map((p) => p.name).join(", ");
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      customer_email: args.email || undefined,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: args.chargedCents,
            product_data: {
              // Shown on the checkout page and the Stripe receipt.
              name: `${BRATABANDHA_STRIPE_LABEL} registration`,
              description: `${pkg}, parents included. Participants: ${names}. Registration ${args.code}.`,
            },
          },
        },
      ],
      metadata: {
        registration_code: args.code,
        event: "bratabandha",
        event_name: BRATABANDHA_STRIPE_LABEL,
        package: pkg,
        participants: names.slice(0, 500),
        charged_cents: String(args.chargedCents),
      },
      payment_intent_data: {
        // What the Dashboard payments list shows for this payment.
        description: `${BRATABANDHA_STRIPE_LABEL}: ${pkg} (${args.code})`,
        metadata: {
          registration_code: args.code,
          event: "bratabandha",
          event_name: BRATABANDHA_STRIPE_LABEL,
        },
      },
      success_url: `${base}/register/bratabandha?ticket=success&code=${encodeURIComponent(args.code)}`,
      cancel_url: `${base}/register/bratabandha?ticket=cancelled&code=${encodeURIComponent(args.code)}`,
    });
    return { id: session.id, url: session.url ?? undefined };
  } catch (error) {
    console.error("Could not create Stripe checkout session for Ihi/Ketaa Pooja:", error);
    return undefined;
  }
}

async function sendPendingConfirmation(args: {
  name: string;
  email: string;
  code: string;
  participants: { name: string; ceremony: "ihi" | "ketaa" }[];
  guestCount: number;
  chargedCents: number;
}): Promise<boolean> {
  if (!args.email) return false;
  const props = {
    name: args.name,
    registrationCode: args.code,
    participants: args.participants,
    guestCount: args.guestCount,
    chargedCents: args.chargedCents,
    paid: false,
  };
  const html = await render(BratabandhaConfirmationEmail(props));
  const text = await render(BratabandhaConfirmationEmail(props), { plainText: true });
  const result = await sendEmail({
    to: args.email,
    subject: `Your Ihi & Ketaa Pooja registration, ${args.code}`,
    html,
    text,
  });
  return result.sent;
}

async function expireSession(sessionId: string): Promise<void> {
  const stripe = getStripe();
  if (!stripe) return;
  try {
    await stripe.checkout.sessions.expire(sessionId);
  } catch (error) {
    console.error("Could not expire orphaned Ihi/Ketaa Pooja session:", (error as Error).message);
  }
}
