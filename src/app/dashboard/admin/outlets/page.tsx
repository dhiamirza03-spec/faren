import { deleteOutletAction, upsertOutletAction } from "@/app/dashboard/admin/actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { FormField } from "@/components/form-field";
import { supabase } from "@/lib/supabase";

import { AdminCard, PageHeader, requireAdminPage } from "../helpers";

export default async function AdminOutletsPage() {
  await requireAdminPage();

  const { data } = await supabase.from("tb_outlet").select("*").order("id", { ascending: true });
  const outlets = data ?? [];
  const redirectTo = "/dashboard/admin/outlets";

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="CRUD Outlet"
        title="Atur outlet laundry"
        description="Tambah, edit, dan hapus outlet langsung dari halaman khusus outlet."
      />

      <AdminCard title="Tambah Outlet">
        <form action={upsertOutletAction} className="grid gap-4 md:grid-cols-[1.1fr_1.5fr_0.9fr_auto]">
          <input type="hidden" name="redirect_to" value={redirectTo} />
          <FormField label="Nama outlet">
            <input name="nama" required placeholder="Nama outlet" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          </FormField>
          <FormField label="Alamat">
            <input name="alamat" placeholder="Alamat outlet" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          </FormField>
          <FormField label="Telepon">
            <input name="tlp" placeholder="Telepon" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          </FormField>
          <button type="submit" className="rounded-2xl bg-[var(--color-ink)] px-5 py-3 text-sm font-semibold text-white">
            Tambah
          </button>
        </form>
      </AdminCard>

      <AdminCard title="Daftar Outlet">
        <div className="space-y-3">
          {outlets.map((outlet) => (
            <div key={outlet.id} className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-shell)] p-4">
              <div className="grid gap-3 xl:grid-cols-[1fr_auto]">
                <form action={upsertOutletAction} className="grid gap-3 md:grid-cols-3">
                  <input type="hidden" name="redirect_to" value={redirectTo} />
                  <input type="hidden" name="id" value={outlet.id} />
                  <FormField label="Nama outlet">
                    <input name="nama" defaultValue={outlet.nama} className="w-full rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  </FormField>
                  <FormField label="Alamat">
                    <input name="alamat" defaultValue={outlet.alamat ?? ""} className="w-full rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  </FormField>
                  <FormField label="Telepon">
                    <input name="tlp" defaultValue={outlet.tlp ?? ""} className="w-full rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  </FormField>
                  <ConfirmSubmitButton
                    label="Update"
                    confirmTitle="Simpan perubahan outlet?"
                    confirmMessage={`Data outlet ${outlet.nama} akan diperbarui.`}
                    className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-[var(--color-ink)]"
                  />
                </form>
                <form action={deleteOutletAction}>
                  <input type="hidden" name="redirect_to" value={redirectTo} />
                  <input type="hidden" name="id" value={outlet.id} />
                  <ConfirmSubmitButton
                    label="Hapus"
                    confirmTitle="Hapus outlet ini?"
                    confirmMessage={`Outlet ${outlet.nama} akan dihapus permanen.`}
                    confirmLabel="Ya, hapus"
                    className="rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white"
                  />
                </form>
              </div>
            </div>
          ))}
        </div>
      </AdminCard>
    </main>
  );
}
