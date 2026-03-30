import { createMemberAction } from "@/app/dashboard/admin/actions";
import { FormField } from "@/components/form-field";
import { supabase } from "@/lib/supabase";

import { AdminCard, PageHeader, requireKasirPage } from "../../admin/helpers";

export default async function KasirMembersPage() {
  await requireKasirPage();

  const { data } = await supabase.from("tb_member").select("*").order("id", { ascending: false });
  const members = data ?? [];
  const redirectTo = "/dashboard/kasir/members";

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Registrasi Pelanggan"
        title="Tambah pelanggan baru dari meja kasir"
        description="Kasir dapat mendaftarkan pelanggan yang datang langsung ke outlet agar transaksi bisa diproses lebih cepat."
      />

      <AdminCard title="Form Pelanggan Baru">
        <form action={createMemberAction} className="grid gap-4">
          <input type="hidden" name="redirect_to" value={redirectTo} />
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Nama pelanggan">
              <input
                name="nama"
                required
                placeholder="Nama pelanggan"
                className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none"
              />
            </FormField>
            <FormField label="Telepon">
              <input
                name="tlp"
                placeholder="Telepon"
                className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none"
              />
            </FormField>
          </div>
          <div className="grid gap-4 md:grid-cols-[1fr_220px]">
            <FormField label="Alamat">
              <textarea
                name="alamat"
                rows={3}
                placeholder="Alamat pelanggan"
                className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none"
              />
            </FormField>
            <FormField label="Jenis kelamin">
              <select
                name="jenis_kelamin"
                className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none"
              >
                <option value="">Jenis kelamin</option>
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </FormField>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-2xl bg-[var(--color-ink)] px-5 py-3 text-sm font-semibold text-white"
            >
              Simpan pelanggan
            </button>
          </div>
        </form>
      </AdminCard>

      <AdminCard title="Daftar Pelanggan">
        <div className="overflow-x-auto rounded-[24px] border border-[var(--color-border)]">
          <table className="min-w-full text-sm">
            <thead className="bg-[var(--color-shell)] text-left text-[var(--color-muted)]">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Jenis Kelamin</th>
                <th className="px-4 py-3">Telepon</th>
                <th className="px-4 py-3">Alamat</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id} className="border-t border-[var(--color-border)]">
                  <td className="px-4 py-3 font-medium text-[var(--color-ink)]">{member.nama}</td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">{member.jenis_kelamin ?? "-"}</td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">{member.tlp ?? "-"}</td>
                  <td className="px-4 py-3 text-[var(--color-muted)]">{member.alamat ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminCard>
    </main>
  );
}
