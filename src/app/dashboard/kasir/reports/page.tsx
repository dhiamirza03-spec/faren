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
  requireKasirPage,
  transactionTotal,
} from "../../admin/helpers";

function inDateRange(date: string, from: string, until: string) {
  const source = new Date(date).getTime();
  const afterFrom = from ? source >= new Date(`${from}T00:00:00`).getTime() : true;
  const beforeUntil = until ? source <= new Date(`${until}T23:59:59`).getTime() : true;

  return afterFrom && beforeUntil;
}

export default async function KasirReportsPage({
  searchParams,
}: Readonly<{
  searchParams: SearchParams;
}>) {
  const kasir = await requireKasirPage();

  const filters = await searchParams;
  const reportFrom = typeof filters.from === "string" ? filters.from : "";
  const reportUntil = typeof filters.until === "string" ? filters.until : "";

  const { data } = await supabase
    .from("tb_transaksi")
    .select(
      "id, kode_invoice, tgl, batas_waktu, biaya_tambahan, diskon, pajak, status, dibayar, tb_member(nama), tb_outlet(nama), tb_user(nama), tb_detail_transaksi(id, qty, keterangan, tb_paket(id, nama_paket, harga))",
    )
    .order("tgl", { ascending: false });

  const transactions = (data ?? []).filter((transaction) => {
    const outletName = relationItem(transaction.tb_outlet)?.nama ?? "";
    return outletName === (kasir.outletNama ?? "");
  });

  const filteredTransactions = transactions.filter((transaction) =>
    inDateRange(transaction.tgl, reportFrom, reportUntil),
  );

  const omzet = filteredTransactions.reduce((sum, transaction) => sum + transactionTotal(transaction), 0);
  const paidCount = filteredTransactions.filter((item) => item.dibayar === "dibayar").length;
  const activeCount = filteredTransactions.filter((item) => item.status !== "diambil").length;
  const exportQuery = new URLSearchParams();

  if (reportFrom) exportQuery.set("from", reportFrom);
  if (reportUntil) exportQuery.set("until", reportUntil);
  if (kasir.outletNama) exportQuery.set("outlet", kasir.outletNama);

  const exportSuffix = exportQuery.toString() ? `?${exportQuery.toString()}` : "";

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Generate Laporan"
        title="Laporan kasir per outlet"
        description="Kasir dapat melihat laporan transaksi berdasarkan rentang tanggal untuk outlet yang sedang ditangani, lalu mengunduh hasilnya ke Excel atau PDF."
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
            <input
              value={kasir.outletNama ?? "Belum terhubung ke outlet"}
              disabled
              className="w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-shell)] px-4 py-3 outline-none"
            />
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
          note="Jumlah invoice yang masuk dalam hasil filter kasir."
        />
        <MetricCard
          label="Sudah Dibayar"
          value={`${paidCount}`}
          note="Invoice yang status pembayarannya sudah lunas."
        />
        <MetricCard
          label="Masih Aktif"
          value={`${activeCount}`}
          note="Invoice yang masih berjalan di outlet ini."
        />
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <MetricCard
          label="Omzet Terfilter"
          value={currency(omzet)}
          note="Akumulasi nilai transaksi sesuai rentang tanggal aktif."
        />
        <MetricCard
          label="Outlet"
          value={kasir.outletNama ?? "-"}
          note="Semua hasil laporan kasir dibatasi ke outlet ini."
        />
      </section>

      <AdminCard title="Tabel Laporan Kasir">
        <div className="overflow-x-auto rounded-[24px] border border-[var(--color-border)]">
          <table className="min-w-full text-sm">
            <thead className="bg-[var(--color-shell)] text-left text-[var(--color-muted)]">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Petugas</th>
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
                  <td className="px-4 py-3 text-[var(--color-muted)]">{relationItem(transaction.tb_user)?.nama ?? "-"}</td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">{dateTime(transaction.tgl)}</td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">{transaction.status} / {transaction.dibayar}</td>
                  <td className="px-4 py-3 font-medium text-[var(--color-ink)]">{currency(transactionTotal(transaction))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-sm text-[var(--color-muted)]">
          Export laporan kasir otomatis mengikuti outlet dan filter tanggal yang sedang aktif.
        </p>
      </AdminCard>
    </main>
  );
}
