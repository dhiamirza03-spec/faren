import { deletePackageAction, upsertPackageAction } from "@/app/dashboard/admin/actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { FormField } from "@/components/form-field";
import { supabase } from "@/lib/supabase";

import {
  AdminCard,
  PageHeader,
  packageTypes,
  relationItem,
  requireAdminPage,
} from "../helpers";

export default async function AdminPackagesPage() {
  await requireAdminPage();

  const [outletsRes, packagesRes] = await Promise.all([
    supabase.from("tb_outlet").select("*").order("id", { ascending: true }),
    supabase
      .from("tb_paket")
      .select("id, id_outlet, jenis, nama_paket, harga, tb_outlet(id, nama, alamat, tlp)")
      .order("id", { ascending: true }),
  ]);

  const outlets = outletsRes.data ?? [];
  const packages = packagesRes.data ?? [];
  const redirectTo = "/dashboard/admin/packages";

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="CRUD Paket"
        title="Kelola paket dan produk cucian"
        description="Semua paket laundry bisa ditambah, diperbarui, dan dihapus dari halaman ini."
      />

      <AdminCard title="Tambah Paket">
        <form action={upsertPackageAction} className="grid gap-4 md:grid-cols-[1fr_1fr_1fr_160px_auto]">
          <input type="hidden" name="redirect_to" value={redirectTo} />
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
          <FormField label="Jenis paket">
            <select name="jenis" required className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
              <option value="">Jenis paket</option>
              {packageTypes.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Nama paket">
            <input name="nama_paket" required placeholder="Nama paket" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          </FormField>
          <FormField label="Harga">
            <input name="harga" type="number" min="0" placeholder="Harga" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          </FormField>
          <button type="submit" className="rounded-2xl bg-[var(--color-ink)] px-5 py-3 text-sm font-semibold text-white">
            Tambah
          </button>
        </form>
      </AdminCard>

      <AdminCard title="Daftar Paket">
        <div className="space-y-3">
          {packages.map((pkg) => (
            <div key={pkg.id} className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-shell)] p-4">
              <div className="grid gap-3 xl:grid-cols-[1fr_auto]">
                <form action={upsertPackageAction} className="grid gap-3 md:grid-cols-4">
                  <input type="hidden" name="redirect_to" value={redirectTo} />
                  <input type="hidden" name="id" value={pkg.id} />
                  <FormField label="Outlet">
                    <select name="id_outlet" defaultValue={String(pkg.id_outlet ?? "")} className="w-full rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none">
                      {outlets.map((outlet) => (
                        <option key={outlet.id} value={outlet.id}>
                          {outlet.nama}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FormField label="Jenis paket">
                    <select name="jenis" defaultValue={pkg.jenis} className="w-full rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none">
                      {packageTypes.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FormField label="Nama paket">
                    <input name="nama_paket" defaultValue={pkg.nama_paket} className="w-full rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  </FormField>
                  <FormField label="Harga">
                    <input name="harga" type="number" min="0" defaultValue={pkg.harga} className="w-full rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  </FormField>
                  <ConfirmSubmitButton
                    label="Update"
                    confirmTitle="Simpan perubahan paket?"
                    confirmMessage={`Paket ${pkg.nama_paket} akan diperbarui.`}
                    className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-[var(--color-ink)]"
                  />
                </form>
                <form action={deletePackageAction}>
                  <input type="hidden" name="redirect_to" value={redirectTo} />
                  <input type="hidden" name="id" value={pkg.id} />
                  <ConfirmSubmitButton
                    label="Hapus"
                    confirmTitle="Hapus paket ini?"
                    confirmMessage={`Paket ${pkg.nama_paket} akan dihapus permanen.`}
                    confirmLabel="Ya, hapus"
                    className="rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white"
                  />
                </form>
              </div>
              <p className="mt-3 text-sm text-[var(--color-muted)]">
                Outlet: {relationItem(pkg.tb_outlet)?.nama ?? "-"}
              </p>
            </div>
          ))}
        </div>
      </AdminCard>
    </main>
  );
}
