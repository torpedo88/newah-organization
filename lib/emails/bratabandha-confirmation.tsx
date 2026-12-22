import {
  BRATABANDHA_EVENT,
  BRATABANDHA_GUEST_FREE_UNDER,
  BRATABANDHA_GUEST_PRICE_DOLLARS,
  CEREMONY_LABEL,
} from "@/lib/constants/bratabandha";
import { ORG } from "@/lib/legal/org";
import { siteUrl } from "@/lib/site";

/** Plain light styling, same reasoning as the Mha Puja email (Gmail dark mode). */
const INK = "#1A1A1A";
const MUTED = "#5A5A5A";
const FAINT = "#8A8A8A";
const RULE = "#E4E4E4";
const PATASI = "#B00E27";

const label = {
  margin: "0 0 6px",
  fontSize: "13px",
  color: MUTED,
  textTransform: "uppercase" as const,
  letterSpacing: "0.08em",
};

export function BratabandhaConfirmationEmail({
  name,
  registrationCode,
  participants,
  guestCount,
  chargedCents,
  paid,
}: {
  name: string;
  registrationCode: string;
  participants: { name: string; ceremony: "ihi" | "ketaa" }[];
  guestCount: number;
  chargedCents: number;
  paid: boolean;
}) {
  return (
    <div
      style={{
        fontFamily: "Arial, Helvetica, sans-serif",
        maxWidth: "560px",
        margin: "0 auto",
        padding: "32px 24px",
        backgroundColor: "#FFFFFF",
        color: INK,
        fontSize: "16px",
        lineHeight: "1.55",
      }}
    >
      <p style={{ margin: "0 0 24px", fontSize: "14px", color: FAINT, textAlign: "center" }}>
        {ORG.name} &mdash; {ORG.chapter}
      </p>

      <h1 style={{ margin: "0 0 12px", color: PATASI, fontSize: "24px" }}>
        {paid ? `You're registered: ${BRATABANDHA_EVENT.name}` : `Almost there: ${BRATABANDHA_EVENT.name}`}
      </h1>

      <p style={{ margin: "0 0 20px" }}>Dear {name || "friend"},</p>
      <p style={{ margin: "0 0 20px" }}>
        {paid
          ? "Your registration is confirmed. We look forward to seeing your family."
          : "We have your registration. It is held once payment at Stripe is complete."}
      </p>

      <div style={{ margin: "24px 0", padding: "16px 20px", backgroundColor: "#FAFAFA", border: `1px solid ${RULE}`, borderRadius: "8px" }}>
        <p style={label}>Registration code</p>
        <p style={{ margin: "0 0 16px", fontFamily: "monospace", fontSize: "20px" }}>{registrationCode}</p>

        <p style={label}>Participants</p>
        {participants.map((p) => (
          <p key={p.name} style={{ margin: "0 0 4px" }}>
            {p.name}: {CEREMONY_LABEL[p.ceremony]}
          </p>
        ))}
        <p style={{ margin: "12px 0 16px", color: MUTED, fontSize: "14px" }}>Parents included.</p>

        <p style={label}>When and where</p>
        <p style={{ margin: "0 0 16px" }}>
          {BRATABANDHA_EVENT.date}, {BRATABANDHA_EVENT.schedule}
          <br />
          {BRATABANDHA_EVENT.venue}, {BRATABANDHA_EVENT.city}
        </p>

        <p style={label}>{paid ? "Paid" : "Amount due"}</p>
        <p style={{ margin: 0 }}>${(chargedCents / 100).toFixed(2)}</p>
      </div>

      {guestCount > 0 && (
        <p style={{ margin: "0 0 20px", color: MUTED, fontSize: "14px" }}>
          You expect {guestCount} extra guest{guestCount === 1 ? "" : "s"}. Extra guests pay $
          {BRATABANDHA_GUEST_PRICE_DOLLARS} each on arrival; children under {BRATABANDHA_GUEST_FREE_UNDER} are free.
        </p>
      )}

      <p style={{ margin: "0 0 20px", color: MUTED, fontSize: "14px" }}>
        Questions, or need to make a change? Reply to this email or write to{" "}
        <a href={`mailto:${ORG.contactEmail}`} style={{ color: PATASI }}>
          {ORG.contactEmail}
        </a>
        .
      </p>

      <hr style={{ border: 0, borderTop: `1px solid ${RULE}`, margin: "24px 0" }} />
      <p style={{ margin: 0, fontSize: "12px", color: FAINT }}>
        <a href={siteUrl()} style={{ color: FAINT }}>
          {siteUrl().replace(/^https?:\/\//, "")}
        </a>
      </p>
    </div>
  );
}
