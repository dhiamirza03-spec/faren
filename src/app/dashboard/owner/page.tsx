import Link from "next/link";

import { supabase } from "@/lib/supabase";

import {
  AdminCard,
  MetricCard,
  PageHeader,
  currency,
  dateTime,
  relationItem,
  requireOwnerPage,
  transactionTotal,
} from "../admin/helpers";

export default async function OwnerDashboardPage() {
  await requireOwnerPage();

  const [outletsRes, usersRes, membersRes, transactionsRes] = await Promise.all([
    supabase.from("tb_outlet").select("*").order("id", { ascending: true }),
    supabase.from("tb_user").select("id, role"),
    supabase.from("tb_member").select("id"),
    supabase
      .from("tb_transaksi")
      .select(
        "id, kode_invoice, tgl, batas_waktu, biaya_tambahan, diskon, pajak, status, dibayar, tb_member(nama), tb_outlet(nama), tb_user(nama), tb_detail_transaksi(id, qty, keterangan, tb_paket(id, nama_paket, harga))",
      )
      .order("tgl", { ascending: false }),
  ]);

  const outlets = outletsRes.data ?? [];
  const users = usersRes.data ?? [];
  const members = membersRes.data ?? [];
  const transactions = transactionsRes.data ?? [];

  const omzet = transactions.reduce((sum, transaction) => sum + transactionTotal(transaction), 0);
  const activeOrders = transactions.filter((item) => item.status !== "diambil").length;
  const paidOrders = transactions.filter((item) => item.dibayar === "dibayar").length;
  const ownerUsers = users.filter((item) => item.role === "owner").length;
  const kasirUsers = users.filter((item) => item.role === "kasir").length;
  const adminUsers = users.filter((item) => item.role === "admin").length;
  const recentTransactions = transactions.slice(0, 6);
  const outletSummaries = outlets.map((outlet) => {
    const outletTransactions = transactions.filter(
      (transaction) => relationItem(transaction.tb_outlet)?.nama === outlet.nama,
    );

    return {
      id: outlet.id,
      nama: outlet.nama,
      transaksi: outletTransactions.length,
      omzet: outletTransactions.reduce((sum, transaction) => sum + transactionTotal(transaction), 0),
    };
  });

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Dashboard Owner"
        title="Pantau performa bisnis laundry dari satu halaman"
        description="Dashboard owner dirancang dengan gaya yang sama seperti admin, tetapi fokusnya pada ringkasan performa outlet, omzet, transaksi aktif, dan akses cepat ke laporan."
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Omzet"
          value={currency(omzet)}
          note="Akumulasi nilai seluruh transaksi yang tersimpan saat ini."
        />
        <MetricCard
          label="Transaksi Aktif"
          value={`${activeOrders}`}
          note="Transaksi yang belum sampai status diambil."
        />
        <MetricCard
          label="Transaksi Dibayar"
          value={`${paidOrders}`}
          note="Jumlah invoice yang status pembayarannya sudah lunas."
        />
        <MetricCard
          label="Pelanggan"
          value={`${members.length}`}
          note="Total member laundry yang terdaftar di sistem."
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <AdminCard title="Ringkasan Outlet">
          <div className="space-y-3">
            {outletSummaries.map((outlet) => (
              <div
                key={outlet.id}
                className="flex flex-col gap-3 rounded-[24px] border border-[var(--color-border)] bg-[var(--color-shell)] p-4 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="text-base font-semibold text-[var(--color-ink)]">{outlet.nama}</p>
                  <p className="mt-1 text-sm text-[var(--color-muted)]">
                    {outlet.transaksi} transaksi tercatat di outlet ini.
                  </p>
                </div>
                <div className="text-left md:text-right">
                  <p className="text-sm text-[var(--color-muted)]">Omzet outlet</p>
                  <p className="mt-1 text-lg font-semibold text-[var(--color-ink)]">
                    {currency(outlet.omzet)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </AdminCard>

        <AdminCard title="Komposisi Pengguna">
          <div className="grid gap-3">
            <div className="rounded-[24px] bg-[var(--color-shell)] p-5">
              <p className="text-sm text-[var(--color-muted)]">Admin</p>
              <p className="mt-2 text-3xl font-semibold text-[var(--color-ink)]">{adminUsers}</p>
            </div>
            <div className="rounded-[24px] bg-[var(--color-shell)] p-5">
              <p className="text-sm text-[var(--color-muted)]">Kasir</p>
              <p className="mt-2 text-3xl font-semibold text-[var(--color-ink)]">{kasirUsers}</p>
            </div>
            <div className="rounded-[24px] bg-[var(--color-shell)] p-5">
              <p className="text-sm text-[var(--color-muted)]">Owner</p>
              <p className="mt-2 text-3xl font-semibold text-[var(--color-ink)]">{ownerUsers}</p>
            </div>
            <Link
              href="/dashboard/owner/reports"
              className="rounded-2xl bg-[var(--color-accent)] px-5 py-3 text-center text-sm font-semibold text-white"
            >
              Buka Generate Laporan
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
      </AdminCard>
    </main>
  );
}
