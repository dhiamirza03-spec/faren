"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { logoutAction } from "@/app/actions";
import type { SessionUser } from "@/lib/auth";
import { formatRole } from "@/lib/utils";

const roleDescriptions = {
  admin: "Kelola data master, transaksi, dan laporan operasional laundry.",
  kasir: "Catat transaksi baru, update status proses, dan terima pembayaran pelanggan.",
  owner: "Pantau performa outlet dan laporan bisnis dari satu tempat.",
};

const menuByRole = {
  admin: [
    { href: "/dashboard/admin", label: "Beranda" },
    { href: "/dashboard/admin/members", label: "Registrasi Pelanggan" },
    { href: "/dashboard/admin/transactions", label: "Catat Transaksi" },
    { href: "/dashboard/admin/packages", label: "Kelola Paket" },
    { href: "/dashboard/admin/outlets", label: "Kelola Outlet" },
    { href: "/dashboard/admin/users", label: "Kelola Pengguna" },
    { href: "/dashboard/admin/reports", label: "Laporan" },
  ],
  kasir: [
    { href: "/dashboard/kasir", label: "Dashboard Kasir" },
    { href: "/dashboard/kasir/members", label: "Registrasi Pelanggan" },
    { href: "/dashboard/kasir/transactions", label: "Catat Transaksi" },
    { href: "/dashboard/kasir/reports", label: "Laporan" },
  ],
  owner: [
    { href: "/dashboard/owner", label: "Dashboard Owner" },
    { href: "/dashboard/owner/reports", label: "Laporan" },
  ],
};

export function DashboardSidebar({ user }: Readonly<{ user: SessionUser }>) {
  const pathname = usePathname();
  const menu = menuByRole[user.role];

  return (
    <aside className="mb-4 rounded-[28px] bg-[linear-gradient(160deg,#113e54_0%,#0b2734_50%,#091923_100%)] p-6 text-white shadow-[0_20px_60px_rgba(17,62,84,0.18)] lg:sticky lg:top-6 lg:mb-0 lg:w-80 lg:self-start lg:p-7">
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-white/55">LaundryKu</p>
          <h1 className="mt-3 text-2xl font-semibold">Panel Operasional</h1>
          <p className="mt-3 text-sm leading-7 text-white/72">{roleDescriptions[user.role]}</p>
        </div>

        <div className="rounded-[24px] border border-white/12 bg-white/8 p-5 backdrop-blur-sm">
          <p className="text-xs uppercase tracking-[0.24em] text-white/55">Login Sebagai</p>
          <p className="mt-3 text-xl font-semibold">{user.nama}</p>
          <p className="mt-1 text-sm text-white/72">
            {formatRole(user.role)} | @{user.username}
          </p>
          <p className="mt-3 text-sm text-white/72">
            Outlet: {user.outletNama ?? "Belum terhubung ke outlet"}
          </p>
        </div>

        <nav className="space-y-2">
          {menu.map((item) => {
            const isActive =
              pathname === item.href ||
              (
                item.href !== "/dashboard/admin" &&
                item.href !== "/dashboard/owner" &&
                item.href !== "/dashboard/kasir" &&
                pathname.startsWith(`${item.href}/`)
              );

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-2xl px-4 py-3 text-sm transition ${
                  isActive
                    ? "border border-white/50 bg-[var(--color-shell)] text-[var(--color-ink)] shadow-[0_14px_30px_rgba(9,25,35,0.16)]"
                    : "bg-transparent text-white hover:bg-white/12 hover:text-white"
                }`}
              >
                <span className={isActive ? "font-semibold text-[var(--color-ink)]" : "text-white"}>
                  {item.label}
                </span>
                <span
                  className={`text-xs uppercase tracking-[0.24em] ${
                    isActive ? "text-[var(--color-muted)]" : "text-white/65"
                  }`}
                >
                  {isActive ? "Aktif" : "Buka"}
                </span>
              </Link>
            );
          })}
        </nav>

        <form action={logoutAction}>
          <button
            type="submit"
            className="w-full rounded-2xl border border-white/15 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/10"
          >
            Keluar
          </button>
        </form>
      </div>
    </aside>
  );
}
