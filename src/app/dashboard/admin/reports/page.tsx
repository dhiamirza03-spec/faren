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
  requireAdminPage,
  transactionTotal,
} from "../helpers";

function inDateRange(date: string, from: string, until: string) {
  const source = new Date(date).getTime();
  const afterFrom = from ? source >= new Date(`${from}T00:00:00`).getTime() : true;
  const beforeUntil = until ? source <= new Date(`${until}T23:59:59`).getTime() : true;

  return afterFrom && beforeUntil;
}

export default async function AdminReportsPage({
  searchParams,
}: Readonly<{
  searchParams: SearchParams;
}>) {
  await requireAdminPage();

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
  const dibayarCount = filteredTransactions.filter((item) => item.dibayar === "dibayar").length;
  const exportQuery = new URLSearchParams();

  if (reportFrom) exportQuery.set("from", reportFrom);
  if (reportUntil) exportQuery.set("until", reportUntil);
  if (reportOutlet) exportQuery.set("outlet", reportOutlet);

  const exportSuffix = exportQuery.toString() ? `?${exportQuery.toString()}` : "";
  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Generate Laporan"
        title="Laporan transaksi laundry"
        description="Filter laporan berdasarkan tanggal dan outlet. Tombol export PDF dan Excel sudah disiapkan sebagai placeholder aksi berikutnya."
      />

      <AdminCard title="Filter Laporan">
        <form className="grid gap-4 md:grid-cols-[180px_180px_1fr_auto_auto]">
          <FormField label="Dari tanggal">
            <input type="date" name="from" defaultValue={reportFrom} className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          </FormField>
          <FormField label="Sampai tanggal">
            <input type="date" name="until" defaultValue={reportUntil} className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          </FormField>
          <FormField label="Outlet">
            <select name="outlet" defaultValue={reportOutlet} className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
              <option value="">Semua outlet</option>
              {outlets.map((outlet) => (
                <option key={outlet.id} value={outlet.nama}>
                  {outlet.nama}
                </option>
              ))}
            </select>
          </FormField>
          <button type="submit" className="rounded-2xl bg-[var(--color-accent)] px-5 py-3 text-sm font-semibold text-white">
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
        <MetricCard label="Transaksi Terfilter" value={`${filteredTransactions.length}`} note="Jumlah transaksi pada filter laporan aktif." />
        <MetricCard label="Sudah Dibayar" value={`${dibayarCount}`} note="Transaksi yang status bayarnya sudah lunas." />
        <MetricCard label="Omzet" value={currency(omzet)} note="Total nilai transaksi dari hasil filter." />
      </section>

      <AdminCard title="Tabel Laporan">
        <div className="overflow-x-auto rounded-[24px] border border-[var(--color-border)]">
          <table className="min-w-full text-sm">
            <thead className="bg-[var(--color-shell)] text-left text-[var(--color-muted)]">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Outlet</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Total</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((transaction) => (
                <tr key={transaction.id} className="border-t border-[var(--color-border)]">
                  <td className="px-4 py-3 font-medium text-[var(--color-ink)]">{transaction.kode_invoice}</td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">{relationItem(transaction.tb_member)?.nama ?? "-"}</td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">{relationItem(transaction.tb_outlet)?.nama ?? "-"}</td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">{dateTime(transaction.tgl)}</td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">
                    {transaction.status} / {transaction.dibayar}
                  </td>
                  <td className="px-4 py-3 font-medium text-[var(--color-ink)]">{currency(transactionTotal(transaction))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-sm text-[var(--color-muted)]">
          File laporan mengikuti filter aktif yang sedang Anda pakai di halaman ini.
        </p>
      </AdminCard>
    </main>
  );
}
