import { deleteUserAction, upsertUserAction } from "@/app/dashboard/admin/actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { FormField } from "@/components/form-field";
import { supabase } from "@/lib/supabase";

import {
  AdminCard,
  PageHeader,
  relationItem,
  requireAdminPage,
  userRoles,
} from "../helpers";

export default async function AdminUsersPage() {
  await requireAdminPage();

  const [outletsRes, usersRes] = await Promise.all([
    supabase.from("tb_outlet").select("*").order("id", { ascending: true }),
    supabase
      .from("tb_user")
      .select("id, nama, username, password, id_outlet, role, tb_outlet(id, nama, alamat, tlp)")
      .order("id", { ascending: true }),
  ]);

  const outlets = outletsRes.data ?? [];
  const users = usersRes.data ?? [];
  const redirectTo = "/dashboard/admin/users";

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="CRUD Pengguna"
        title="Kelola akun pengguna sistem"
        description="Halaman ini khusus untuk membuat, mengubah, dan menghapus akun admin, kasir, dan owner."
      />

      <AdminCard title="Tambah Pengguna">
        <form action={upsertUserAction} className="grid gap-4 md:grid-cols-[1fr_1fr_1fr_1fr_160px_auto]">
          <input type="hidden" name="redirect_to" value={redirectTo} />
          <FormField label="Nama pengguna">
            <input name="nama" required placeholder="Nama pengguna" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          </FormField>
          <FormField label="Username">
            <input name="username" required placeholder="Username" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          </FormField>
          <FormField label="Password">
            <input name="password" required placeholder="Password" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          </FormField>
          <FormField label="Outlet">
            <select name="id_outlet" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
              <option value="">Tanpa outlet</option>
              {outlets.map((outlet) => (
                <option key={outlet.id} value={outlet.id}>
                  {outlet.nama}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Peran">
            <select name="role" required className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
              {userRoles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </FormField>
          <button type="submit" className="rounded-2xl bg-[var(--color-ink)] px-5 py-3 text-sm font-semibold text-white">
            Tambah
          </button>
        </form>
      </AdminCard>

      <AdminCard title="Daftar Pengguna">
        <div className="space-y-3">
          {users.map((item) => (
            <div key={item.id} className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-shell)] p-4">
              <div className="grid gap-3 xl:grid-cols-[1fr_auto]">
                <form action={upsertUserAction} className="grid gap-3 md:grid-cols-5">
                  <input type="hidden" name="redirect_to" value={redirectTo} />
                  <input type="hidden" name="id" value={item.id} />
                  <FormField label="Nama pengguna">
                    <input name="nama" defaultValue={item.nama} className="w-full rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  </FormField>
                  <FormField label="Username">
                    <input name="username" defaultValue={item.username} className="w-full rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  </FormField>
                  <FormField label="Password">
                    <input name="password" defaultValue={item.password} className="w-full rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  </FormField>
                  <FormField label="Outlet">
                    <select name="id_outlet" defaultValue={String(item.id_outlet ?? "")} className="w-full rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none">
                      <option value="">Tanpa outlet</option>
                      {outlets.map((outlet) => (
                        <option key={outlet.id} value={outlet.id}>
                          {outlet.nama}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FormField label="Peran">
                    <select name="role" defaultValue={item.role} className="w-full rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none">
                      {userRoles.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <ConfirmSubmitButton
                    label="Update"
                    confirmTitle="Simpan perubahan pengguna?"
                    confirmMessage={`Akun ${item.nama} akan diperbarui.`}
                    className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-[var(--color-ink)]"
                  />
                </form>
                <form action={deleteUserAction}>
                  <input type="hidden" name="redirect_to" value={redirectTo} />
                  <input type="hidden" name="id" value={item.id} />
                  <ConfirmSubmitButton
                    label="Hapus"
                    confirmTitle="Hapus pengguna ini?"
                    confirmMessage={`Akun ${item.nama} akan dihapus permanen.`}
                    confirmLabel="Ya, hapus"
                    className="rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white"
                  />
                </form>
              </div>
              <p className="mt-3 text-sm text-[var(--color-muted)]">
                Outlet: {relationItem(item.tb_outlet)?.nama ?? "-"}
              </p>
            </div>
          ))}
        </div>
      </AdminCard>
    </main>
  );
}
