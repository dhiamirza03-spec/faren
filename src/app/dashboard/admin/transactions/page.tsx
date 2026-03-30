import {
  createTransactionAction,
  deleteTransactionAction,
  updateTransactionAction,
} from "@/app/dashboard/admin/actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { FormField } from "@/components/form-field";
import { supabase } from "@/lib/supabase";

import {
  AdminCard,
  PageHeader,
  currency,
  dateTime,
  paymentStatuses,
  relationItem,
  requireAdminPage,
  transactionStatuses,
  transactionTotal,
} from "../helpers";

export default async function AdminTransactionsPage() {
  const admin = await requireAdminPage();

  const [outletsRes, membersRes, packagesRes, usersRes, transactionsRes] = await Promise.all([
    supabase.from("tb_outlet").select("*").order("id", { ascending: true }),
    supabase.from("tb_member").select("*").order("id", { ascending: true }),
    supabase.from("tb_paket").select("id, nama_paket, harga").order("id", { ascending: true }),
    supabase.from("tb_user").select("id, nama, role").order("id", { ascending: true }),
    supabase
      .from("tb_transaksi")
      .select(
        "id, kode_invoice, tgl, batas_waktu, biaya_tambahan, diskon, pajak, status, dibayar, tb_member(nama), tb_outlet(nama), tb_user(nama), tb_detail_transaksi(id, qty, keterangan, tb_paket(id, nama_paket, harga))",
      )
      .order("tgl", { ascending: false }),
  ]);

  const outlets = outletsRes.data ?? [];
  const members = membersRes.data ?? [];
  const packages = packagesRes.data ?? [];
  const users = usersRes.data ?? [];
  const transactions = transactionsRes.data ?? [];
  const redirectTo = "/dashboard/admin/transactions";

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Entri Transaksi"
        title="Input dan kelola invoice laundry"
        description="Admin dapat menambah transaksi baru, memperbarui status, dan menghapus invoice jika diperlukan."
      />

      <AdminCard title="Form Transaksi Baru">
        <form action={createTransactionAction} className="grid gap-4">
          <input type="hidden" name="redirect_to" value={redirectTo} />
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Outlet">
              <select name="id_outlet" required className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
                <option value="">Pilih outlet</option>
                {outlets.map((outlet) => (
                  <option key={outlet.id} value={outlet.id}>
                    {outlet.nama}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Member">
              <select name="id_member" required className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
                <option value="">Pilih member</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.nama}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Paket">
              <select name="id_paket" required className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
                <option value="">Pilih paket</option>
                {packages.map((pkg) => (
                  <option key={pkg.id} value={pkg.id}>
                    {pkg.nama_paket} - {currency(pkg.harga)}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Pengguna pencatat">
              <select name="id_user" defaultValue={String(admin.id)} className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
                {users.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nama} ({item.role})
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <div className="grid gap-4 md:grid-cols-4">
            <FormField label="Jumlah">
              <input name="qty" type="number" step="0.1" min="0.1" defaultValue="1" placeholder="Qty" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
            </FormField>
            <FormField label="Status">
              <select name="status" defaultValue="baru" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
                {transactionStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Pembayaran">
              <select name="dibayar" defaultValue="belum_dibayar" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
                {paymentStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Batas waktu">
              <input name="batas_waktu" type="datetime-local" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
            </FormField>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <FormField label="Biaya tambahan">
              <input name="biaya_tambahan" type="number" min="0" defaultValue="0" placeholder="Biaya tambahan" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
            </FormField>
            <FormField label="Diskon">
              <input name="diskon" type="number" min="0" defaultValue="0" placeholder="Diskon" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
            </FormField>
            <FormField label="Pajak">
              <input name="pajak" type="number" min="0" defaultValue="0" placeholder="Pajak" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
            </FormField>
          </div>
          <FormField label="Keterangan">
            <textarea name="keterangan" rows={3} placeholder="Keterangan transaksi" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          </FormField>
          <div className="flex justify-end">
            <button type="submit" className="rounded-2xl bg-[var(--color-accent)] px-5 py-3 text-sm font-semibold text-white">
              Simpan transaksi
            </button>
          </div>
        </form>
      </AdminCard>

      <AdminCard title="Daftar Transaksi">
        <div className="overflow-x-auto rounded-[24px] border border-[var(--color-border)]">
          <table className="min-w-full text-sm">
            <thead className="bg-[var(--color-shell)] text-left text-[var(--color-muted)]">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Outlet</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((transaction) => (
                <tr key={transaction.id} className="border-t border-[var(--color-border)] align-top">
                  <td className="px-4 py-4 font-medium text-[var(--color-ink)]">{transaction.kode_invoice}</td>
                  <td className="px-4 py-4 text-[var(--color-muted)]">{relationItem(transaction.tb_member)?.nama ?? "-"}</td>
                  <td className="px-4 py-4 text-[var(--color-muted)]">{relationItem(transaction.tb_outlet)?.nama ?? "-"}</td>
                  <td className="px-4 py-4 text-[var(--color-muted)]">{dateTime(transaction.tgl)}</td>
                  <td className="px-4 py-4 font-medium text-[var(--color-ink)]">{currency(transactionTotal(transaction))}</td>
                  <td className="px-4 py-4">
                    <form action={updateTransactionAction} className="grid gap-2">
                      <input type="hidden" name="redirect_to" value={redirectTo} />
                      <input type="hidden" name="id" value={transaction.id} />
                      <select name="status" defaultValue={transaction.status} className="rounded-xl border border-[var(--color-border)] px-3 py-2 outline-none">
                        {transactionStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                      <select name="dibayar" defaultValue={transaction.dibayar} className="rounded-xl border border-[var(--color-border)] px-3 py-2 outline-none">
                        {paymentStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                      <ConfirmSubmitButton
                        label="Update"
                        confirmTitle="Simpan perubahan transaksi?"
                        confirmMessage={`Status invoice ${transaction.kode_invoice} akan diperbarui.`}
                        className="rounded-xl bg-white px-3 py-2 font-semibold text-[var(--color-ink)]"
                      />
                    </form>
                  </td>
                  <td className="px-4 py-4">
                    <form action={deleteTransactionAction}>
                      <input type="hidden" name="redirect_to" value={redirectTo} />
                      <input type="hidden" name="id" value={transaction.id} />
                      <ConfirmSubmitButton
                        label="Hapus"
                        confirmTitle="Hapus transaksi ini?"
                        confirmMessage={`Invoice ${transaction.kode_invoice} akan dihapus permanen.`}
                        confirmLabel="Ya, hapus"
                        className="rounded-xl bg-rose-600 px-3 py-2 text-sm font-semibold text-white"
                      />
                    </form>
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
