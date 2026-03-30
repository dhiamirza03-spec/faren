import Link from "next/link";

import { FormField } from "@/components/form-field";
import { supabase } from "@/lib/supabase";

import {
  AdminCard,
  MetricCard,
  PageHeader,
  SearchParams,
  currency,
  dateTime,
  relationItem,
  requireOwnerPage,
  transactionTotal,
} from "../../admin/helpers";

function inDateRange(date: string, from: string, until: string) {
  const source = new Date(date).getTime();
  const afterFrom = from ? source >= new Date(`${from}T00:00:00`).getTime() : true;
  const beforeUntil = until ? source <= new Date(`${until}T23:59:59`).getTime() : true;

  return afterFrom && beforeUntil;
}

export default async function OwnerReportsPage({
  searchParams,
}: Readonly<{
  searchParams: SearchParams;
}>) {
  await requireOwnerPage();

  const filters = await searchParams;
  const reportFrom = typeof filters.from === "string" ? filters.from : "";
  const reportUntil = typeof filters.until === "string" ? filters.until : "";
  const reportOutlet = typeof filters.outlet === "string" ? filters.outlet : "";

  const [outletsRes, transactionsRes] = await Promise.all([
    supabase.from("tb_outlet").select("*").order("id", { ascending: true }),
    supabase
      .from("tb_transaksi")
      .select(
        "id, kode_invoice, tgl, batas_waktu, biaya_tambahan, diskon, pajak, status, dibayar, tb_member(nama), tb_outlet(nama), tb_user(nama), tb_detail_transaksi(id, qty, keterangan, tb_paket(id, nama_paket, harga))",
      )
      .order("tgl", { ascending: false }),
  ]);

  const outlets = outletsRes.data ?? [];
  const transactions = transactionsRes.data ?? [];
  const filteredTransactions = transactions.filter((transaction) => {
    const byDate = inDateRange(transaction.tgl, reportFrom, reportUntil);
    const outletName = relationItem(transaction.tb_outlet)?.nama ?? "";
    const byOutlet = reportOutlet ? outletName === reportOutlet : true;
    return byDate && byOutlet;
  });

  const omzet = filteredTransactions.reduce((sum, transaction) => sum + transactionTotal(transaction), 0);
  const paidCount = filteredTransactions.filter((item) => item.dibayar === "dibayar").length;
  const activeCount = filteredTransactions.filter((item) => item.status !== "diambil").length;
  const exportQuery = new URLSearchParams();

  if (reportFrom) exportQuery.set("from", reportFrom);
  if (reportUntil) exportQuery.set("until", reportUntil);
  if (reportOutlet) exportQuery.set("outlet", reportOutlet);

  const exportSuffix = exportQuery.toString() ? `?${exportQuery.toString()}` : "";

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Generate Laporan"
        title="Laporan owner dengan filter lengkap"
        description="Owner dapat memantau seluruh transaksi laundry, memfilter per outlet dan tanggal, lalu mengunduh laporan dalam format Excel atau PDF."
      />

      <AdminCard title="Filter Laporan">
        <form className="grid gap-4 md:grid-cols-[180px_180px_1fr_auto_auto]">
          <FormField label="Dari tanggal">
            <input
              type="date"
              name="from"
              defaultValue={reportFrom}
              className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none"
            />
          </FormField>
          <FormField label="Sampai tanggal">
            <input
              type="date"
              name="until"
              defaultValue={reportUntil}
              className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none"
            />
          </FormField>
          <FormField label="Outlet">
            <select
              name="outlet"
              defaultValue={reportOutlet}
              className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none"
            >
              <option value="">Semua outlet</option>
              {outlets.map((outlet) => (
                <option key={outlet.id} value={outlet.nama}>
                  {outlet.nama}
                </option>
              ))}
            </select>
          </FormField>
          <button
            type="submit"
            className="rounded-2xl bg-[var(--color-accent)] px-5 py-3 text-sm font-semibold text-white"
          >
            Terapkan
          </button>
          <div className="grid gap-2 sm:grid-cols-2">
            <Link
              href={`/dashboard/admin/reports/export/excel${exportSuffix}`}
              className="rounded-2xl border border-[var(--color-border)] px-4 py-3 text-center text-sm font-semibold text-[var(--color-ink)]"
            >
              Export Excel
            </Link>
            <Link
              href={`/dashboard/admin/reports/export/pdf${exportSuffix}`}
              className="rounded-2xl border border-[var(--color-border)] px-4 py-3 text-center text-sm font-semibold text-[var(--color-ink)]"
            >
              Export PDF
            </Link>
          </div>
        </form>
      </AdminCard>

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard
          label="Transaksi Terfilter"
          value={`${filteredTransactions.length}`}
          note="Jumlah invoice yang masuk dalam filter aktif."
        />
        <MetricCard
          label="Sudah Dibayar"
          value={`${paidCount}`}
          note="Invoice yang sudah lunas dari transaksi terfilter."
        />
        <MetricCard
          label="Masih Aktif"
          value={`${activeCount}`}
          note="Invoice yang masih berjalan dan belum diambil."
        />
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <MetricCard
          label="Omzet Terfilter"
          value={currency(omzet)}
          note="Akumulasi nilai transaksi sesuai filter laporan."
        />
        <MetricCard
          label="Outlet Terlibat"
          value={`${new Set(filteredTransactions.map((item) => relationItem(item.tb_outlet)?.nama ?? "")).size}`}
          note="Jumlah outlet yang muncul pada hasil filter saat ini."
        />
      </section>

      <AdminCard title="Tabel Laporan Owner">
        <div className="overflow-x-auto rounded-[24px] border border-[var(--color-border)]">
          <table className="min-w-full text-sm">
            <thead className="bg-[var(--color-shell)] text-left text-[var(--color-muted)]">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Outlet</th>
                <th className="px-4 py-3">Petugas</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Total</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((transaction) => (
                <tr key={transaction.id} className="border-t border-[var(--color-border)]">
                  <td className="px-4 py-3 font-medium text-[var(--color-ink)]">
                    {transaction.kode_invoice}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">
                    {relationItem(transaction.tb_member)?.nama ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">
                    {relationItem(transaction.tb_outlet)?.nama ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">
                    {relationItem(transaction.tb_user)?.nama ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">
                    {dateTime(transaction.tgl)}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">
                    {transaction.status} / {transaction.dibayar}
                  </td>
                  <td className="px-4 py-3 font-medium text-[var(--color-ink)]">
                    {currency(transactionTotal(transaction))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-sm text-[var(--color-muted)]">
          Export laporan owner memakai filter yang sedang aktif di halaman ini.
        </p>
      </AdminCard>
    </main>
  );
}
