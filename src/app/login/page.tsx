import { redirect } from "next/navigation";

import { LoginForm } from "@/app/login/login-form";
import { ActionPopup } from "@/components/action-popup";
import { getSessionUser } from "@/lib/auth";

export default async function LoginPage() {
  const user = await getSessionUser();

  if (user) {
    redirect(`/dashboard/${user.role}`);
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--color-shell)] px-6 py-12">
      <ActionPopup />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(226,145,86,0.16),_transparent_30%),radial-gradient(circle_at_bottom_right,_rgba(17,62,84,0.16),_transparent_35%)]" />
      <section className="relative grid w-full max-w-5xl overflow-hidden rounded-[32px] border border-white/60 bg-white shadow-[0_30px_100px_rgba(17,62,84,0.18)] lg:grid-cols-[1.15fr_0.85fr]">
        <div className="hidden bg-[linear-gradient(135deg,#113e54_0%,#0b2734_55%,#091923_100%)] p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="space-y-5">
            <span className="inline-flex w-fit rounded-full border border-white/20 px-4 py-1 text-xs uppercase tracking-[0.3em] text-white/75">
              Faren Laundry
            </span>
            <div className="space-y-3">
              <h1 className="max-w-md text-4xl font-semibold leading-tight">
                Kelola outlet, transaksi, dan operasional laundry dari satu tempat.
              </h1>
              <p className="max-w-md text-sm leading-7 text-white/72">
                Login menggunakan akun yang sudah tersimpan di tabel `tb_user`, lalu sistem akan
                mengarahkan Anda ke halaman sesuai role.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center px-6 py-8 sm:px-10 lg:px-12">
          <div className="mx-auto w-full max-w-md space-y-8">
            <div className="space-y-3">
              <p className="text-sm font-medium uppercase tracking-[0.25em] text-[var(--color-accent)]">
                Login Sistem
              </p>
              <div>
                <h2 className="text-3xl font-semibold text-[var(--color-ink)]">
                  Masuk ke aplikasi laundry
                </h2>
                <p className="mt-2 text-sm leading-7 text-[var(--color-muted)]">
                  Gunakan username dan password dari data karyawan atau owner yang ada di database
                  Anda.
                </p>
              </div>
            </div>

            <LoginForm />
          </div>
        </div>
      </section>
    </main>
  );
}
