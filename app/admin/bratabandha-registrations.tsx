import type { SupabaseClient } from "@supabase/supabase-js";
import { toDollars } from "@/lib/payments/fees";
import { formatDateTime } from "@/lib/constants/time";
import { CEREMONY_LABEL, type Ceremony } from "@/lib/constants/bratabandha";

type Row = {
  id: number;
  registration_code: string;
  full_name: string;
  phone: string;
  email: string;
  participants: { name: string; ceremony: Ceremony }[];
  ihi_count: number;
  ketaa_count: number;
  guest_count: number;
  charged_cents: number;
  payment_status: string;
  created_at: string;
};

/**
 * Ihi / Ketaa Pooja registrations. One event, a few dozen households at most,
 * so one read covers the table.
 * shortcut: unpaged select caps at PostgREST's 1,000 rows; page it if that ever matters.
 */
export default async function BratabandhaRegistrations({
  supabase,
  panelClassName,
}: {
  supabase: SupabaseClient;
  panelClassName: string;
}) {
  const { data, error } = await supabase
    .from("bratabandha_registrations")
    .select(
      "id, registration_code, full_name, phone, email, participants, ihi_count, ketaa_count, " +
        "guest_count, charged_cents, payment_status, created_at",
    )
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className={panelClassName}>
        <p className="py-10 text-center text-alert">Could not load registrations: {error.message}</p>
      </div>
    );
  }

  const rows = (data ?? []) as unknown as Row[];
  const paid = rows.filter((r) => r.payment_status === "paid");
  const stats = [
    { label: "Households paid", value: `${paid.length} of ${rows.length}` },
    { label: "Ihi (paid)", value: String(paid.reduce((n, r) => n + r.ihi_count, 0)) },
    { label: "Ketaa (paid)", value: String(paid.reduce((n, r) => n + r.ketaa_count, 0)) },
    { label: "Extra guests expected", value: String(paid.reduce((n, r) => n + r.guest_count, 0)) },
    { label: "Paid by card", value: `$${toDollars(paid.reduce((n, r) => n + r.charged_cents, 0))}` },
  ];

  return (
    <div className={panelClassName}>
      <div className="mb-8 grid gap-3 sm:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-xs uppercase tracking-wide text-white/55">{s.label}</p>
            <p className="mt-1 text-xl font-bold text-white">{s.value}</p>
          </div>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="py-10 text-center text-white/60">No registrations yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-white">
            <thead className="text-xs uppercase tracking-wide text-white/55">
              <tr>
                <th className="px-3 py-2">Code</th>
                <th className="px-3 py-2">Parent</th>
                <th className="px-3 py-2">Participants</th>
                <th className="px-3 py-2">Guests</th>
                <th className="px-3 py-2">Amount</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Registered</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-white/10 align-top">
                  <td className="px-3 py-2 font-mono">{r.registration_code}</td>
                  <td className="px-3 py-2">
                    <p className="font-semibold">{r.full_name}</p>
                    <p className="text-white/60">{r.phone}</p>
                    <p className="text-white/60">{r.email}</p>
                  </td>
                  <td className="px-3 py-2">
                    {r.participants.map((p) => (
                      <p key={p.name}>
                        {p.name} <span className="text-white/60">({CEREMONY_LABEL[p.ceremony]})</span>
                      </p>
                    ))}
                  </td>
                  <td className="px-3 py-2">{r.guest_count}</td>
                  <td className="px-3 py-2">${toDollars(r.charged_cents)}</td>
                  <td className={`px-3 py-2 ${r.payment_status === "paid" ? "text-[#4ADE80]" : r.payment_status === "failed" ? "text-alert" : "text-white/70"}`}>
                    {r.payment_status}
                  </td>
                  <td className="px-3 py-2 text-white/60">{formatDateTime(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
