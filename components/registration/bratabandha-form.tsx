"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Minus, Plus, Trash2 } from "lucide-react";
import {
  bratabandhaRegistrationSchema,
  BratabandhaRegistration,
  ceremonyCounts,
} from "@/lib/validation/bratabandha-registration";
import { formatPhoneAsTyped } from "@/lib/validation/contact";
import { registerBratabandha } from "@/lib/actions/register-bratabandha";
import NhuDayaBackdrop from "@/components/ui/nhu-daya-backdrop";
import { LiquidButton } from "@/components/ui/liquid-glass-button";
import PatasiFrame from "@/components/ui/patasi-frame";
import { CONSENT_TEXT } from "@/lib/legal/org";
import { toDollars } from "@/lib/payments/fees";
import {
  BRATABANDHA_EVENT,
  BRATABANDHA_GUEST_FREE_UNDER,
  BRATABANDHA_GUEST_PRICE_DOLLARS,
  BRATABANDHA_MAX_GUESTS,
  BRATABANDHA_MAX_PARTICIPANTS,
  CEREMONY_LABEL,
  packageCents,
} from "@/lib/constants/bratabandha";

const fieldClass =
  "w-full px-4 py-3 rounded-xl bg-white/[0.08] border border-white/15 text-white placeholder-white/50 focus:outline-none focus:border-patasi focus:bg-white/[0.12] focus:shadow-[0_0_0_4px_rgba(192,16,43,0.35)] transition-all";

export default function BratabandhaForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionId] = useState(() => crypto.randomUUID());

  const form = useForm<BratabandhaRegistration>({
    resolver: zodResolver(bratabandhaRegistrationSchema),
    mode: "onSubmit",
    defaultValues: {
      fullName: "",
      phone: "",
      email: "",
      participants: [{ name: "", ceremony: "ihi" }],
      guestCount: 0,
      consentGiven: false,
    },
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "participants" });

  const participants = useWatch({ control: form.control, name: "participants" }) ?? [];
  const guestCount = useWatch({ control: form.control, name: "guestCount" }) ?? 0;
  const consentGiven = useWatch({ control: form.control, name: "consentGiven" }) === true;
  const { ihi, ketaa } = ceremonyCounts(participants);
  const chargedCents = packageCents(ihi, ketaa) ?? 0;

  const consentParts = CONSENT_TEXT.split(/(Terms and Conditions|Privacy Policy)/);
  const errors = form.formState.errors;

  const onSubmit = async (data: BratabandhaRegistration) => {
    setIsSubmitting(true);
    try {
      const result = await registerBratabandha({ ...data, submissionId });
      if (!result.success) {
        if (result.error?.toLowerCase().includes("email")) form.setError("email", { message: result.error });
        else form.setError("root", { message: result.error });
        return;
      }
      if (result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
        return;
      }
      form.setError("root", {
        message:
          "You are already registered under this email. Please check your inbox for the original " +
          "confirmation, or contact us if you cannot find it.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen px-4 py-12 sm:px-6 lg:px-8">
      <NhuDayaBackdrop />
      <div className="relative mx-auto max-w-md">
        <div className="mb-10 text-center">
          <div className="mb-6 flex justify-center">
            <Image
              src="/images/newah-full-logo-transparent.png"
              alt="Newah Organization of America"
              width={1024}
              height={1024}
              priority
              className="size-40 object-contain drop-shadow-[0_10px_30px_rgba(0,0,0,0.55)]"
            />
          </div>
          <h1 className="mb-2 text-4xl font-bold text-white">{BRATABANDHA_EVENT.name} Registration</h1>
          <p className="text-lg font-semibold text-lun">{BRATABANDHA_EVENT.nepaliTitle}</p>
          <p className="mt-2 text-base text-white/70">
            {BRATABANDHA_EVENT.date} &middot; {BRATABANDHA_EVENT.schedule}
          </p>
        </div>

        <PatasiFrame>
          <div className="bg-haku/35 p-8 backdrop-blur-[3px] md:p-10">
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <div className="space-y-4">
                <h2 className="text-sm font-semibold text-white">Parent or guardian</h2>
                <Field id="fullName" label="Name" error={errors.fullName?.message}>
                  <input id="fullName" type="text" {...form.register("fullName")} placeholder="Your name" className={fieldClass} />
                </Field>
                <Field id="phone" label="Phone Number" error={errors.phone?.message}>
                  <input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="(555) 123-4567"
                    className={fieldClass}
                    {...form.register("phone")}
                    onChange={(event) => {
                      event.target.value = formatPhoneAsTyped(event.target.value);
                      form.register("phone").onChange(event);
                    }}
                  />
                </Field>
                <Field id="email" label="Email" error={errors.email?.message}>
                  <input id="email" type="email" {...form.register("email")} placeholder="you@example.com" className={fieldClass} />
                </Field>
              </div>

              <div className="space-y-4 border-t border-white/10 pt-6">
                <h2 className="text-sm font-semibold text-white">Participants</h2>
                {fields.map((field, index) => (
                  <div key={field.id} className="space-y-3 rounded-2xl border border-white/12 bg-white/[0.04] p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-white">Participant {index + 1}</p>
                      {fields.length > 1 && (
                        <button
                          type="button"
                          onClick={() => remove(index)}
                          aria-label={`Remove participant ${index + 1}`}
                          className="text-white/60 hover:text-white"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </div>
                    <input
                      aria-label={`Participant ${index + 1} name`}
                      type="text"
                      {...form.register(`participants.${index}.name`)}
                      placeholder="Child's full name"
                      className={fieldClass}
                    />
                    {errors.participants?.[index]?.name && (
                      <p className="text-sm text-alert">{errors.participants[index]?.name?.message}</p>
                    )}
                    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Ceremony">
                      {(["ihi", "ketaa"] as const).map((c) => (
                        <label
                          key={c}
                          className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-sm text-white has-[:checked]:border-patasi has-[:checked]:bg-patasi/20"
                        >
                          <input type="radio" value={c} {...form.register(`participants.${index}.ceremony`)} className="accent-patasi" />
                          {CEREMONY_LABEL[c]}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
                {fields.length < BRATABANDHA_MAX_PARTICIPANTS ? (
                  <button
                    type="button"
                    onClick={() => append({ name: "", ceremony: "ihi" })}
                    className="flex items-center gap-2 text-sm font-semibold text-lun hover:text-white"
                  >
                    <Plus className="size-4" /> Add a second participant from the same household
                  </button>
                ) : (
                  <p className="text-xs text-white/55">
                    More than {BRATABANDHA_MAX_PARTICIPANTS} participants? Please contact the organizers.
                  </p>
                )}
                {errors.participants?.root?.message && (
                  <p className="text-sm text-alert">{errors.participants.root.message}</p>
                )}
                {errors.participants?.message && <p className="text-sm text-alert">{errors.participants.message}</p>}
              </div>

              <div className="space-y-3 border-t border-white/10 pt-6">
                <h2 className="text-sm font-semibold text-white">Extra guests</h2>
                <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-white">Guests besides parents</p>
                    <p className="text-xs text-white/55">
                      ${BRATABANDHA_GUEST_PRICE_DOLLARS} each, paid on arrival. Under {BRATABANDHA_GUEST_FREE_UNDER} free.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StepButton
                      label="Fewer guests"
                      disabled={guestCount <= 0}
                      onClick={() => form.setValue("guestCount", Math.max(0, guestCount - 1))}
                    >
                      <Minus className="size-4" />
                    </StepButton>
                    <span className="w-6 text-center text-lg font-bold text-white">{guestCount}</span>
                    <StepButton
                      label="More guests"
                      disabled={guestCount >= BRATABANDHA_MAX_GUESTS}
                      onClick={() => form.setValue("guestCount", Math.min(BRATABANDHA_MAX_GUESTS, guestCount + 1))}
                    >
                      <Plus className="size-4" />
                    </StepButton>
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-lg border border-white/10 bg-white/5 p-4">
                {ihi > 0 && (
                  <Line label={`${CEREMONY_LABEL.ihi} × ${ihi}`} />
                )}
                {ketaa > 0 && <Line label={`${CEREMONY_LABEL.ketaa} × ${ketaa}`} />}
                <p className="text-xs text-white/55">Parents included.</p>
                <div className="flex justify-between border-t border-white/10 pt-3 text-sm font-medium text-white">
                  <span>Total to be charged now:</span>
                  <span>${toDollars(chargedCents)}</span>
                </div>
              </div>
              <p className="text-xs text-white/55">Payment is taken securely by Stripe at the next step. Card only.</p>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input type="checkbox" {...form.register("consentGiven")} className="mt-1 size-5 shrink-0 cursor-pointer accent-patasi" />
                  <span className="text-sm leading-relaxed text-white/80">
                    {consentParts.map((part, index) =>
                      part === "Terms and Conditions" || part === "Privacy Policy" ? (
                        <Link
                          key={index}
                          href={part === "Privacy Policy" ? "/privacy" : "/terms"}
                          target="_blank"
                          className="font-semibold text-white underline underline-offset-2"
                        >
                          {part}
                        </Link>
                      ) : (
                        <span key={index}>{part}</span>
                      ),
                    )}
                  </span>
                </label>
                {!consentGiven && form.formState.isSubmitted && (
                  <p className="mt-2 text-sm text-alert">Please agree before submitting.</p>
                )}
              </div>

              {errors.root && (
                <div className="rounded-lg border border-alert bg-alert/10 p-4">
                  <p className="text-sm text-alert">{errors.root.message}</p>
                </div>
              )}

              <LiquidButton type="submit" disabled={isSubmitting || chargedCents === 0} size="xxl" className="w-full text-white">
                {isSubmitting ? (
                  <>
                    <LoaderCircle className="size-5 animate-spin" aria-hidden />
                    <span>Taking you to payment&hellip;</span>
                  </>
                ) : (
                  <span>Pay ${toDollars(chargedCents)} and register</span>
                )}
              </LiquidButton>
            </form>
          </div>
        </PatasiFrame>

        <nav className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-white/50">
          <Link href="/bratabandha" className="underline underline-offset-2 hover:text-white/80">Event details</Link>
          <Link href="/privacy" className="underline underline-offset-2 hover:text-white/80">Privacy Policy</Link>
          <Link href="/terms" className="underline underline-offset-2 hover:text-white/80">Terms and Conditions</Link>
        </nav>
      </div>
    </div>
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-white">{label}</label>
      {children}
      {error && <p className="mt-1 text-sm text-alert">{error}</p>}
    </div>
  );
}

function Line({ label }: { label: string }) {
  return <p className="text-sm text-white">{label}</p>;
}

function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex size-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-white transition hover:bg-white/[0.14] disabled:opacity-40"
    >
      {children}
    </button>
  );
}
