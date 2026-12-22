import Link from "next/link";
import NhuDayaBackdrop from "@/components/ui/nhu-daya-backdrop";
import { ORG } from "@/lib/legal/org";
import { BRATABANDHA_EVENT } from "@/lib/constants/bratabandha";

/**
 * Return screen after Stripe. Like the Mha Puja one, it never claims payment:
 * ?ticket=success can be typed by anyone, only the webhook marks a row paid.
 */
export default function BratabandhaTicketReturn({
  outcome,
  code,
}: {
  outcome: "success" | "cancelled";
  code: string;
}) {
  const shown = /^IKP-\d{4}-[A-Z0-9]{6}$/.test(code) ? code : null;
  const completed = outcome === "success";

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
      <NhuDayaBackdrop />
      <div className="relative mx-auto w-full max-w-2xl">
        <div className="rounded-3xl border border-white/10 bg-white/[0.07] p-8 text-center backdrop-blur-xl shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]">
          <h1 className="mb-2 text-3xl font-bold text-white">{completed ? "Thank you" : "Payment cancelled"}</h1>
          <p className="mb-8 text-lg text-white/70">
            {completed
              ? `Your ${BRATABANDHA_EVENT.name} registration is being confirmed.`
              : "Nothing was charged, and your registration is not yet held."}
          </p>

          {shown && (
            <div className="mb-8 rounded-2xl border border-white/10 bg-white/[0.06] p-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/55">Registration number</p>
              <p className="font-mono text-3xl font-bold text-white">{shown}</p>
            </div>
          )}

          <div className="mb-8 rounded-2xl border border-lun/50 bg-lun/10 p-5 text-left">
            <p className="font-bold text-white">
              {BRATABANDHA_EVENT.date}, {BRATABANDHA_EVENT.schedule}
            </p>
            <p className="mt-1 text-sm text-white/75">
              {BRATABANDHA_EVENT.venue}, {BRATABANDHA_EVENT.city}.{" "}
              {completed
                ? "Stripe emails your receipt, and we email a confirmation once the payment is recorded."
                : "You can retry below."}{" "}
              Questions: {ORG.contactEmail}.
            </p>
          </div>

          <p className="text-sm text-white/55">
            <Link
              href={completed ? "/bratabandha" : "/register/bratabandha"}
              className="underline underline-offset-4 hover:text-white/80"
            >
              {completed ? "Back to the event page" : "Retry registration"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
