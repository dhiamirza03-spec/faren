import Link from "next/link";

import { supabase } from "@/lib/supabase";

import {
  AdminCard,
  MetricCard,
  PageHeader,
  currency,
  dateTime,
  relationItem,
  requireKasirPage,
  transactionTotal,
} from "../admin/helpers";

export default async function KasirDashboardPage() {
  const kasir = await requireKasirPage();

  const [membersRes, packagesRes, transactionsRes] = await Promise.all([
    supabase.from("tb_member").select("id"),
    supabase.from("tb_paket").select("id"),
    supabase
      .from("tb_transaksi")
      .select(
        "id, kode_invoice, tgl, batas_waktu, biaya_tambahan, diskon, pajak, status, dibayar, id_user, tb_member(nama), tb_outlet(nama), tb_user(nama), tb_detail_transaksi(id, qty, keterangan, tb_paket(id, nama_paket, harga))",
      )
      .order("tgl", { ascending: false }),
  ]);

  const members = membersRes.data ?? [];
  const packages = packagesRes.data ?? [];
  const transactions = transactionsRes.data ?? [];
  const handledTransactions = transactions.filter((item) => item.id_user === kasir.id);
  const activeTransactions = handledTransactions.filter((item) => item.status !== "diambil").length;
  const paidTransactions = handledTransactions.filter((item) => item.dibayar === "dibayar").length;
  const omzet = handledTransactions.reduce((sum, transaction) => sum + transactionTotal(transaction), 0);
  const recentTransactions = handledTransactions.slice(0, 6);

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Dashboard Kasir"
        title="Meja operasional transaksi laundry"
        description="Halaman kasir dibuat setara dengan role lain, tetapi fokus pada pelayanan pelanggan, transaksi harian, dan pemantauan invoice yang sedang berjalan."
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Transaksi Ditangani"
          value={`${handledTransactions.length}`}
          note="Total transaksi yang tercatat atas nama kasir yang sedang login."
        />
        <MetricCard
          label="Masih Aktif"
          value={`${activeTransactions}`}
          note="Jumlah invoice yang belum sampai status diambil."
        />
        <MetricCard
          label="Sudah Dibayar"
          value={`${paidTransactions}`}
          note="Invoice yang sudah lunas dari transaksi yang Anda tangani."
        />
        <MetricCard
          label="Omzet Tercatat"
          value={currency(omzet)}
          note="Total nilai transaksi yang masuk melalui akun kasir ini."
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <AdminCard title="Ringkasan Operasional">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-[24px] bg-[var(--color-shell)] p-5">
              <p className="text-sm text-[var(--color-muted)]">Pelanggan</p>
              <p className="mt-2 text-3xl font-semibold text-[var(--color-ink)]">{members.length}</p>
            </div>
            <div className="rounded-[24px] bg-[var(--color-shell)] p-5">
              <p className="text-sm text-[var(--color-muted)]">Paket Cucian</p>
              <p className="mt-2 text-3xl font-semibold text-[var(--color-ink)]">{packages.length}</p>
            </div>
            <div className="rounded-[24px] bg-[var(--color-shell)] p-5">
              <p className="text-sm text-[var(--color-muted)]">Outlet Aktif</p>
              <p className="mt-2 text-lg font-semibold text-[var(--color-ink)]">
                {kasir.outletNama ?? "Belum terhubung"}
              </p>
            </div>
          </div>
        </AdminCard>

        <AdminCard title="Akses Cepat">
          <div className="grid gap-3">
            <Link
              href="/dashboard/kasir/members"
              className="rounded-2xl bg-[var(--color-shell)] px-5 py-4 text-sm font-semibold text-[var(--color-ink)]"
            >
              Registrasi pelanggan baru
            </Link>
            <Link
              href="/dashboard/kasir/transactions"
              className="rounded-2xl bg-[var(--color-shell)] px-5 py-4 text-sm font-semibold text-[var(--color-ink)]"
            >
              Input transaksi laundry
            </Link>
            <Link
              href="/dashboard/kasir/reports"
              className="rounded-2xl bg-[var(--color-accent)] px-5 py-4 text-center text-sm font-semibold text-white"
            >
              Buka generate laporan
            </Link>
          </div>
        </AdminCard>
      </section>

      <AdminCard title="Transaksi Terbaru">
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
              {recentTransactions.map((transaction) => (
                <tr key={transaction.id} className="border-t border-[var(--color-border)]">
                  <td className="px-4 py-3 font-medium text-[var(--color-ink)]">{transaction.kode_invoice}</td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">{relationItem(transaction.tb_member)?.nama ?? "-"}</td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">{relationItem(transaction.tb_outlet)?.nama ?? "-"}</td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">{dateTime(transaction.tgl)}</td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">{transaction.status} / {transaction.dibayar}</td>
                  <td className="px-4 py-3 font-medium text-[var(--color-ink)]">{currency(transactionTotal(transaction))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminCard>
    </main>
  );
}
