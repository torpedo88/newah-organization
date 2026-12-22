import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Clock, MapPin, Phone, Ticket } from "lucide-react";
import SiteHeader from "@/components/ui/site-header";
import NhuDayaBackdrop from "@/components/ui/nhu-daya-backdrop";
import LatticeDivider from "@/components/ui/lattice-divider";
import { LiquidButton } from "@/components/ui/liquid-glass-button";
import { ORG } from "@/lib/legal/org";
import {
  BRATABANDHA_CONTACTS,
  BRATABANDHA_EVENT,
  BRATABANDHA_FEES,
  BRATABANDHA_GUEST_FREE_UNDER,
  BRATABANDHA_GUEST_PRICE_DOLLARS,
} from "@/lib/constants/bratabandha";

const PAGE_TITLE = `${BRATABANDHA_EVENT.name}, ${ORG.chapter}`;
const PAGE_DESCRIPTION =
  `${BRATABANDHA_EVENT.longName} with the Newah Organization of America, Northern California ` +
  `Chapter. ${BRATABANDHA_EVENT.date}, ${BRATABANDHA_EVENT.venue}, Richmond, CA.`;

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/bratabandha" },
  openGraph: { url: "/bratabandha", title: PAGE_TITLE, description: PAGE_DESCRIPTION, type: "website" },
  twitter: { card: "summary_large_image", title: PAGE_TITLE, description: PAGE_DESCRIPTION },
};

function Section({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`mx-auto w-full max-w-5xl px-5 sm:px-8 ${className}`}>{children}</section>;
}

function RegisterButton({ text }: { text: string }) {
  return (
    <Link href="/register/bratabandha">
      <LiquidButton size="xxl" className="text-white">
        <Ticket className="mr-2 size-5" />
        {text}
      </LiquidButton>
    </Link>
  );
}

export default function BratabandhaPage() {
  return (
    <div className="relative min-h-screen">
      <NhuDayaBackdrop />
      <SiteHeader />

      <main className="relative pt-28 pb-24">
        <Section className="pt-6 pb-14 text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-lun">{BRATABANDHA_EVENT.date}</p>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold text-white sm:text-5xl md:text-6xl">
            {BRATABANDHA_EVENT.name}
          </h1>
          <p className="mt-3 text-xl font-semibold text-lun sm:text-2xl">{BRATABANDHA_EVENT.nepaliTitle}</p>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-white/75">{BRATABANDHA_EVENT.tagline}</p>
          <div className="mt-10 flex justify-center">
            <RegisterButton text="Register" />
          </div>
        </Section>

        <LatticeDivider />

        <Section className="py-14">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
              <CalendarDays className="mb-3 size-6 text-lun" />
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-white/55">When</p>
              <p className="text-xl font-bold text-white">{BRATABANDHA_EVENT.date}</p>
              <p className="mt-2 flex items-center gap-2 text-sm text-white/70">
                <Clock className="size-4 text-lun" aria-hidden />
                {BRATABANDHA_EVENT.schedule}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
              <MapPin className="mb-3 size-6 text-lun" />
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-white/55">Where</p>
              <p className="text-xl font-bold text-white">{BRATABANDHA_EVENT.venue}</p>
              <p className="text-white/70">{BRATABANDHA_EVENT.city}</p>
            </div>
          </div>
        </Section>

        <Section className="py-14">
          <h2 className="mb-6 text-center text-3xl font-bold text-white">Registration fees</h2>
          <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]">
            <table className="w-full text-left text-white">
              <tbody>
                {BRATABANDHA_FEES.map((fee) => (
                  <tr key={fee.label} className="border-b border-white/10 last:border-0">
                    <td className="px-5 py-4 text-white/85">{fee.label}</td>
                    <td className="px-5 py-4 text-right font-bold">{fee.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mx-auto mt-6 max-w-2xl space-y-2 text-sm text-white/70">
            <li>Every package includes the participants&rsquo; parents.</li>
            <li>
              Extra guests pay ${BRATABANDHA_GUEST_PRICE_DOLLARS} per person on arrival. Children under{" "}
              {BRATABANDHA_GUEST_FREE_UNDER} are free.
            </li>
            <li>More than two participants from one household? Please call one of the organizers below.</li>
          </ul>
        </Section>

        <LatticeDivider />

        <Section className="py-14 text-center">
          <h2 className="mb-4 text-3xl font-bold text-white">Register your child</h2>
          <p className="mx-auto mb-8 max-w-xl text-white/70">
            Register and pay online so the chapter can prepare for every participant.
          </p>
          <RegisterButton text="Register and pay" />

          <div className="mx-auto mt-10 grid max-w-3xl gap-3 sm:grid-cols-2">
            {BRATABANDHA_CONTACTS.map((contact) => (
              <div
                key={contact.phone}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white/80"
              >
                <Phone className="size-4 text-lun" aria-hidden />
                <span className="font-semibold text-white">{contact.name}</span>
                <a href={`tel:${contact.phone.replace(/\D/g, "")}`} className="hover:text-white">
                  {contact.phone}
                </a>
              </div>
            ))}
          </div>

          <p className="mt-6 text-sm text-white/55">
            Questions? Write to{" "}
            <a href={`mailto:${ORG.contactEmail}`} className="underline underline-offset-2 hover:text-white/80">
              {ORG.contactEmail}
            </a>
            .
          </p>
        </Section>
      </main>
    </div>
  );
}
