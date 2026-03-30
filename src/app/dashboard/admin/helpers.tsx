import { redirect } from "next/navigation";

import { getSessionUser } from "@/lib/auth";

export type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export type OutletRow = {
  id: number;
  nama: string;
  alamat: string | null;
  tlp: string | null;
};

export type MemberRow = {
  id: number;
  nama: string;
  alamat: string | null;
  jenis_kelamin: string | null;
  tlp: string | null;
};

export type PackageRow = {
  id: number;
  id_outlet: number | null;
  jenis: string;
  nama_paket: string;
  harga: number;
  tb_outlet: OutletRow | OutletRow[] | null;
};

export type UserRow = {
  id: number;
  nama: string;
  username: string;
  password: string;
  id_outlet: number | null;
  role: "admin" | "kasir" | "owner";
  tb_outlet: OutletRow | OutletRow[] | null;
};

export type TransactionDetail = {
  id: number;
  qty: number;
  keterangan: string | null;
  tb_paket:
    | { id: number; nama_paket: string; harga: number }
    | { id: number; nama_paket: string; harga: number }[]
    | null;
};

export type TransactionRow = {
  id: number;
  kode_invoice: string;
  tgl: string;
  batas_waktu: string | null;
  biaya_tambahan: number;
  diskon: number;
  pajak: number;
  status: "baru" | "proses" | "selesai" | "diambil";
  dibayar: "dibayar" | "belum_dibayar";
  tb_member: { nama: string } | { nama: string }[] | null;
  tb_outlet: { nama: string } | { nama: string }[] | null;
  tb_user: { nama: string } | { nama: string }[] | null;
  tb_detail_transaksi: TransactionDetail[] | null;
};

export const packageTypes = ["kiloan", "selimut", "bed_cover", "kaos", "lain"] as const;
export const userRoles = ["admin", "kasir", "owner"] as const;
export const transactionStatuses = ["baru", "proses", "selesai", "diambil"] as const;
export const paymentStatuses = ["belum_dibayar", "dibayar"] as const;

export async function requireAdminPage() {
  return requireRolePage("admin");
}

export async function requireOwnerPage() {
  return requireRolePage("owner");
}

export async function requireKasirPage() {
  return requireRolePage("kasir");
}

async function requireRolePage(role: "admin" | "owner" | "kasir") {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== role) {
    redirect(`/dashboard/${user.role}`);
  }

  return user;
}

export function relationItem<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function currency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function dateTime(value: string | null) {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function transactionTotal(transaction: TransactionRow) {
  const subtotal =
    transaction.tb_detail_transaksi?.reduce((sum, detail) => {
      const packageItem = relationItem(detail.tb_paket);
      return sum + detail.qty * (packageItem?.harga ?? 0);
    }, 0) ?? 0;

  return subtotal + transaction.biaya_tambahan + transaction.pajak - transaction.diskon;
}

export function PageHeader({
  eyebrow,
  title,
  description,
}: Readonly<{
  eyebrow: string;
  title: string;
  description: string;
}>) {
  return (
    <section className="rounded-[28px] border border-[var(--color-border)] bg-white p-6 shadow-[0_18px_50px_rgba(17,62,84,0.06)] sm:p-8">
      <p className="text-sm font-medium uppercase tracking-[0.24em] text-[var(--color-accent)]">
        {eyebrow}
      </p>
      <h1 className="mt-3 text-3xl font-semibold text-[var(--color-ink)]">{title}</h1>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--color-muted)]">{description}</p>
    </section>
  );
}

export function AdminCard({
  title,
  children,
}: Readonly<{
  title: string;
  children: React.ReactNode;
}>) {
  return (
    <section className="rounded-[28px] border border-[var(--color-border)] bg-white p-6 shadow-[0_18px_50px_rgba(17,62,84,0.06)] sm:p-8">
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold text-[var(--color-ink)]">{title}</h2>
        {children}
      </div>
    </section>
  );
}

export function MetricCard({
  label,
  value,
  note,
}: Readonly<{
  label: string;
  value: string;
  note: string;
}>) {
  return (
    <article className="rounded-[24px] border border-[var(--color-border)] bg-white p-5 shadow-[0_12px_30px_rgba(17,62,84,0.04)]">
      <p className="text-sm text-[var(--color-muted)]">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-[var(--color-ink)]">{value}</p>
      <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">{note}</p>
    </article>
  );
}
