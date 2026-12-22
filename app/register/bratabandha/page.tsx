import { Metadata } from "next";
import { BRATABANDHA_EVENT } from "@/lib/constants/bratabandha";
import BratabandhaForm from "@/components/registration/bratabandha-form";
import BratabandhaTicketReturn from "@/components/registration/bratabandha-ticket-return";

const PAGE_TITLE = `${BRATABANDHA_EVENT.name} Registration, Newah Organization`;
const PAGE_DESCRIPTION =
  `Register for ${BRATABANDHA_EVENT.longName}, ${BRATABANDHA_EVENT.date}, ` +
  `with the Newah Organization of America, Northern California Chapter.`;

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/register/bratabandha" },
  openGraph: { url: "/register/bratabandha", title: PAGE_TITLE, description: PAGE_DESCRIPTION, type: "website" },
  twitter: { card: "summary_large_image", title: PAGE_TITLE, description: PAGE_DESCRIPTION },
};

export default async function RegisterBratabandhaPage({
  searchParams,
}: {
  searchParams: Promise<{ ticket?: string; code?: string }>;
}) {
  const { ticket, code } = await searchParams;
  if (ticket === "success" || ticket === "cancelled") {
    return <BratabandhaTicketReturn outcome={ticket} code={code ?? ""} />;
  }
  return <BratabandhaForm />;
}
