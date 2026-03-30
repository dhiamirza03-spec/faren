import { redirect } from "next/navigation";

import {
  createMemberAction,
  createTransactionAction,
  deleteOutletAction,
  deletePackageAction,
  deleteTransactionAction,
  deleteUserAction,
  upsertOutletAction,
  upsertPackageAction,
  upsertUserAction,
  updateTransactionAction,
} from "@/app/dashboard/admin/actions";
import { getSessionUser } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { formatRole } from "@/lib/utils";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

type OutletRow = {
  id: number;
  nama: string;
  alamat: string | null;
  tlp: string | null;
};

type MemberRow = {
  id: number;
  nama: string;
  alamat: string | null;
  jenis_kelamin: string | null;
  tlp: string | null;
};

type PackageRow = {
  id: number;
  id_outlet: number | null;
  jenis: string;
  nama_paket: string;
  harga: number;
  tb_outlet: OutletRow | OutletRow[] | null;
};

type UserRow = {
  id: number;
  nama: string;
  username: string;
  password: string;
  id_outlet: number | null;
  role: "admin" | "kasir" | "owner";
  tb_outlet: OutletRow | OutletRow[] | null;
};

type TransactionDetail = {
  id: number;
  qty: number;
  keterangan: string | null;
  tb_paket:
    | { id: number; nama_paket: string; harga: number }
    | { id: number; nama_paket: string; harga: number }[]
    | null;
};

type TransactionRow = {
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

const packageTypes = ["kiloan", "selimut", "bed_cover", "kaos", "lain"] as const;
const userRoles = ["admin", "kasir", "owner"] as const;
const transactionStatuses = ["baru", "proses", "selesai", "diambil"] as const;
const paymentStatuses = ["belum_dibayar", "dibayar"] as const;

function relationItem<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function currency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function dateTime(value: string | null) {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function transactionTotal(transaction: TransactionRow) {
  const subtotal =
    transaction.tb_detail_transaksi?.reduce((sum, detail) => {
      const packageItem = relationItem(detail.tb_paket);
      return sum + detail.qty * (packageItem?.harga ?? 0);
    }, 0) ?? 0;

  return subtotal + transaction.biaya_tambahan + transaction.pajak - transaction.diskon;
}

function inDateRange(date: string, from: string, until: string) {
  const source = new Date(date).getTime();
  const afterFrom = from ? source >= new Date(`${from}T00:00:00`).getTime() : true;
  const beforeUntil = until ? source <= new Date(`${until}T23:59:59`).getTime() : true;

  return afterFrom && beforeUntil;
}

function Card({
  title,
  children,
  tone = "default",
}: Readonly<{
  title: string;
  children: React.ReactNode;
  tone?: "default" | "accent";
}>) {
  return (
    <section
      className={`rounded-[28px] border p-6 shadow-[0_18px_50px_rgba(17,62,84,0.06)] sm:p-8 ${
        tone === "accent"
          ? "border-transparent bg-[linear-gradient(145deg,#113e54_0%,#0d3143_70%,#0a2230_100%)] text-white"
          : "border-[var(--color-border)] bg-white"
      }`}
    >
      <div className="space-y-6">
        <div>
          <h2 className={`text-2xl font-semibold ${tone === "accent" ? "text-white" : "text-[var(--color-ink)]"}`}>
            {title}
          </h2>
        </div>
        {children}
      </div>
    </section>
  );
}

function Metric({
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

function SectionLink({
  href,
  label,
  note,
}: Readonly<{
  href: string;
  label: string;
  note: string;
}>) {
  return (
    <a
      href={href}
      className="rounded-[22px] border border-[var(--color-border)] bg-white px-5 py-4 shadow-[0_12px_30px_rgba(17,62,84,0.04)] transition hover:-translate-y-0.5"
    >
      <p className="text-sm font-semibold text-[var(--color-ink)]">{label}</p>
      <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">{note}</p>
    </a>
  );
}

export default async function AdminDashboardPage({
  searchParams,
}: Readonly<{
  searchParams: SearchParams;
}>) {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "admin") {
    redirect(`/dashboard/${user.role}`);
  }

  const filters = await searchParams;
  const reportFrom = typeof filters.from === "string" ? filters.from : "";
  const reportUntil = typeof filters.until === "string" ? filters.until : "";
  const reportOutlet = typeof filters.outlet === "string" ? filters.outlet : "";

  const [outletsRes, membersRes, packagesRes, usersRes, transactionsRes] = await Promise.all([
    supabase.from("tb_outlet").select("*").order("id", { ascending: true }),
    supabase.from("tb_member").select("*").order("id", { ascending: true }),
    supabase
      .from("tb_paket")
      .select("id, id_outlet, jenis, nama_paket, harga, tb_outlet(id, nama, alamat, tlp)")
      .order("id", { ascending: true }),
    supabase
      .from("tb_user")
      .select("id, nama, username, password, id_outlet, role, tb_outlet(id, nama, alamat, tlp)")
      .order("id", { ascending: true }),
    supabase
      .from("tb_transaksi")
      .select(
        "id, kode_invoice, tgl, batas_waktu, biaya_tambahan, diskon, pajak, status, dibayar, tb_member(nama), tb_outlet(nama), tb_user(nama), tb_detail_transaksi(id, qty, keterangan, tb_paket(id, nama_paket, harga))",
      )
      .order("tgl", { ascending: false }),
  ]);

  const outlets = (outletsRes.data ?? []) as OutletRow[];
  const members = (membersRes.data ?? []) as MemberRow[];
  const packages = (packagesRes.data ?? []) as PackageRow[];
  const users = (usersRes.data ?? []) as UserRow[];
  const transactions = (transactionsRes.data ?? []) as TransactionRow[];

  const filteredTransactions = transactions.filter((transaction) => {
    const byDate = inDateRange(transaction.tgl, reportFrom, reportUntil);
    const outletName = relationItem(transaction.tb_outlet)?.nama ?? "";
    const byOutlet = reportOutlet ? outletName === reportOutlet : true;
    return byDate && byOutlet;
  });

  const omzet = filteredTransactions.reduce((sum, transaction) => sum + transactionTotal(transaction), 0);
  const dibayarCount = filteredTransactions.filter((item) => item.dibayar === "dibayar").length;
  const prosesCount = filteredTransactions.filter((item) => item.status === "proses").length;

  return (
    <main className="space-y-6">
      <Card title="Ruang Kerja Admin" tone="accent">
        <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4">
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-white/60">Panel Admin Lengkap</p>
              <h1 className="mt-3 max-w-3xl text-3xl font-semibold leading-tight">
                Semua fungsi admin sudah terkumpul dalam satu workspace penuh.
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-white/72">
                Gunakan area ini untuk registrasi pelanggan, mengelola data utama,
                mencatat transaksi, dan menghasilkan laporan tanpa pindah halaman.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-[24px] border border-white/12 bg-white/10 p-5">
                <p className="text-sm text-white/70">Login</p>
                <p className="mt-2 text-2xl font-semibold">{user.nama}</p>
                <p className="mt-1 text-sm text-white/70">{formatRole(user.role)}</p>
              </div>
              <div className="rounded-[24px] border border-white/12 bg-white/10 p-5">
                <p className="text-sm text-white/70">Outlet</p>
                <p className="mt-2 text-2xl font-semibold">{outlets.length}</p>
                <p className="mt-1 text-sm text-white/70">Kelola outlet tersedia</p>
              </div>
              <div className="rounded-[24px] border border-white/12 bg-white/10 p-5">
                <p className="text-sm text-white/70">Pengguna</p>
                <p className="mt-2 text-2xl font-semibold">{users.length}</p>
                <p className="mt-1 text-sm text-white/70">Kelola pengguna tersedia</p>
              </div>
            </div>
          </div>

          <div className="grid gap-3">
            <div className="rounded-[24px] border border-white/12 bg-white/10 p-5">
              <p className="text-sm uppercase tracking-[0.22em] text-white/60">Navigasi Cepat</p>
              <div className="mt-4 grid gap-2">
                <a href="#pelanggan" className="rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/88 transition hover:bg-white/16">Registrasi Pelanggan</a>
                <a href="#transaksi" className="rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/88 transition hover:bg-white/16">Entri Transaksi</a>
                <a href="#outlet" className="rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/88 transition hover:bg-white/16">Kelola Outlet</a>
                <a href="#paket" className="rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/88 transition hover:bg-white/16">Kelola Paket</a>
                <a href="#pengguna" className="rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/88 transition hover:bg-white/16">Kelola Pengguna</a>
                <a href="#laporan" className="rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/88 transition hover:bg-white/16">Generate Laporan</a>
              </div>
            </div>
            <div className="rounded-[24px] border border-white/12 bg-white/10 p-5">
              <p className="text-sm text-white/70">Transaksi</p>
              <p className="mt-2 text-2xl font-semibold">{transactions.length}</p>
              <p className="mt-1 text-sm text-white/70">Entri dan laporan aktif</p>
            </div>
          </div>
        </div>
      </Card>

      <section className="grid gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <SectionLink href="#pelanggan" label="Pelanggan" note="Tambah pelanggan baru dan lihat daftar member." />
        <SectionLink href="#transaksi" label="Transaksi" note="Input order baru lengkap dengan detail paket." />
        <SectionLink href="#outlet" label="Outlet" note="Kelola data outlet yang dipakai sistem." />
        <SectionLink href="#paket" label="Paket" note="Atur daftar produk atau paket cucian." />
        <SectionLink href="#pengguna" label="Pengguna" note="Kelola akun admin, kasir, dan owner." />
        <SectionLink href="#laporan" label="Laporan" note="Filter transaksi dan lihat ringkasan hasil." />
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Metric label="Pelanggan" value={`${members.length}`} note="Admin bisa registrasi pelanggan baru langsung dari panel ini." />
        <Metric label="Paket Cucian" value={`${packages.length}`} note="Semua paket bisa dibuat, diubah, dan dihapus oleh admin." />
        <Metric label="Omzet Laporan" value={currency(omzet)} note="Nilai ini mengikuti filter laporan yang aktif di bagian bawah." />
        <Metric label="Invoice Aktif" value={`${filteredTransactions.length}`} note="Jumlah invoice yang sedang tampil pada area laporan admin." />
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Metric label="Sudah Dibayar" value={`${dibayarCount}`} note="Jumlah transaksi yang status bayarnya sudah lunas." />
        <Metric label="Sedang Proses" value={`${prosesCount}`} note="Order yang masih berjalan di outlet." />
        <Metric label="Pengguna Terdaftar" value={`${users.length}`} note="Akun yang bisa login ke aplikasi saat ini." />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div id="pelanggan" className="scroll-mt-6">
        <Card title="Registrasi Pelanggan">
          <form action={createMemberAction} className="grid gap-4">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>Nama pelanggan</span>
                <input name="nama" required className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none" />
              </label>
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>Telepon</span>
                <input name="tlp" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none" />
              </label>
            </div>
            <div className="grid gap-4 md:grid-cols-[1fr_220px]">
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>Alamat</span>
                <textarea name="alamat" rows={3} className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none" />
              </label>
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>Jenis kelamin</span>
                <select name="jenis_kelamin" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none">
                  <option value="">Pilih</option>
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </label>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="rounded-2xl bg-[var(--color-ink)] px-5 py-3 text-sm font-semibold text-white">
                Simpan pelanggan
              </button>
            </div>
          </form>

          <div className="overflow-x-auto rounded-[24px] border border-[var(--color-border)]">
            <table className="min-w-full text-sm">
              <thead className="bg-[var(--color-shell)] text-left text-[var(--color-muted)]">
                <tr>
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3">JK</th>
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
        </Card>
        </div>

        <div id="transaksi" className="scroll-mt-6">
        <Card title="Entri Transaksi">
          <form action={createTransactionAction} className="grid gap-4">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>Outlet</span>
                <select name="id_outlet" required className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none">
                  <option value="">Pilih outlet</option>
                  {outlets.map((outlet) => (
                    <option key={outlet.id} value={outlet.id}>
                      {outlet.nama}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>Member</span>
                <select name="id_member" required className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none">
                  <option value="">Pilih member</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.nama}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>Paket</span>
                <select name="id_paket" required className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none">
                  <option value="">Pilih paket</option>
                  {packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.nama_paket} - {currency(pkg.harga)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>User pencatat</span>
                <select name="id_user" defaultValue={String(user.id)} className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none">
                  {users.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nama} ({item.role})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>Qty</span>
                <input name="qty" type="number" step="0.1" min="0.1" defaultValue="1" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none" />
              </label>
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>Status</span>
                <select name="status" defaultValue="baru" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none">
                  {transactionStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>Pembayaran</span>
                <select name="dibayar" defaultValue="belum_dibayar" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none">
                  {paymentStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-4">
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>Biaya tambahan</span>
                <input name="biaya_tambahan" type="number" min="0" defaultValue="0" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none" />
              </label>
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>Diskon</span>
                <input name="diskon" type="number" min="0" defaultValue="0" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none" />
              </label>
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>Pajak</span>
                <input name="pajak" type="number" min="0" defaultValue="0" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none" />
              </label>
              <label className="space-y-2 text-sm text-[var(--color-muted)]">
                <span>Batas waktu</span>
                <input name="batas_waktu" type="datetime-local" className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none" />
              </label>
            </div>

            <label className="space-y-2 text-sm text-[var(--color-muted)]">
              <span>Keterangan</span>
              <textarea name="keterangan" rows={3} className="w-full rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none" />
            </label>

            <div className="flex justify-end">
              <button type="submit" className="rounded-2xl bg-[var(--color-accent)] px-5 py-3 text-sm font-semibold text-white">
                Simpan transaksi
              </button>
            </div>
          </form>
        </Card>
        </div>
      </div>

      <div id="outlet" className="scroll-mt-6">
      <Card title="Kelola Outlet">
        <form action={upsertOutletAction} className="grid gap-4 md:grid-cols-[1.1fr_1.4fr_0.9fr_auto]">
          <input type="hidden" name="id" value="" />
          <input name="nama" required placeholder="Nama outlet" className="rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none" />
          <input name="alamat" placeholder="Alamat outlet" className="rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none" />
          <input name="tlp" placeholder="Telepon" className="rounded-2xl border border-[var(--color-border)] px-4 py-3 text-[var(--color-ink)] outline-none" />
          <button type="submit" className="rounded-2xl bg-[var(--color-ink)] px-5 py-3 text-sm font-semibold text-white">
            Tambah
          </button>
        </form>

        <div className="space-y-3">
          {outlets.map((outlet) => (
            <div key={outlet.id} className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-shell)] p-4">
              <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
                <form action={upsertOutletAction} className="grid gap-3 md:grid-cols-3">
                  <input type="hidden" name="id" value={outlet.id} />
                  <input name="nama" defaultValue={outlet.nama} className="rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  <input name="alamat" defaultValue={outlet.alamat ?? ""} className="rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  <input name="tlp" defaultValue={outlet.tlp ?? ""} className="rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  <button type="submit" className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-[var(--color-ink)]">
                    Perbarui
                  </button>
                </form>
                <form action={deleteOutletAction}>
                  <input type="hidden" name="id" value={outlet.id} />
                  <button type="submit" className="rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white">
                    Hapus
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </Card>
      </div>

      <div id="paket" className="scroll-mt-6">
      <Card title="Kelola Paket Cucian">
        <form action={upsertPackageAction} className="grid gap-4 md:grid-cols-[1fr_1fr_1fr_160px_auto]">
          <select name="id_outlet" required className="rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
            <option value="">Pilih outlet</option>
            {outlets.map((outlet) => (
              <option key={outlet.id} value={outlet.id}>
                {outlet.nama}
              </option>
            ))}
          </select>
          <select name="jenis" required className="rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
            <option value="">Jenis</option>
            {packageTypes.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <input name="nama_paket" required placeholder="Nama paket" className="rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          <input name="harga" type="number" min="0" placeholder="Harga" className="rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          <button type="submit" className="rounded-2xl bg-[var(--color-ink)] px-5 py-3 text-sm font-semibold text-white">
            Tambah
          </button>
        </form>

        <div className="space-y-3">
          {packages.map((pkg) => (
            <div key={pkg.id} className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-shell)] p-4">
              <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
                <form action={upsertPackageAction} className="grid gap-3 md:grid-cols-4">
                  <input type="hidden" name="id" value={pkg.id} />
                  <select name="id_outlet" defaultValue={String(pkg.id_outlet ?? "")} className="rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none">
                    {outlets.map((outlet) => (
                      <option key={outlet.id} value={outlet.id}>
                        {outlet.nama}
                      </option>
                    ))}
                  </select>
                  <select name="jenis" defaultValue={pkg.jenis} className="rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none">
                    {packageTypes.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <input name="nama_paket" defaultValue={pkg.nama_paket} className="rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  <input name="harga" type="number" min="0" defaultValue={pkg.harga} className="rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  <button type="submit" className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-[var(--color-ink)]">
                    Perbarui
                  </button>
                </form>
                <form action={deletePackageAction}>
                  <input type="hidden" name="id" value={pkg.id} />
                  <button type="submit" className="rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white">
                    Hapus
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </Card>
      </div>

      <div id="pengguna" className="scroll-mt-6">
      <Card title="Kelola Pengguna">
        <form action={upsertUserAction} className="grid gap-4 md:grid-cols-[1fr_1fr_1fr_1fr_160px_auto]">
          <input name="nama" required placeholder="Nama pengguna" className="rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          <input name="username" required placeholder="Username" className="rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          <input name="password" required placeholder="Password" className="rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          <select name="id_outlet" className="rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
            <option value="">Tanpa outlet</option>
            {outlets.map((outlet) => (
              <option key={outlet.id} value={outlet.id}>
                {outlet.nama}
              </option>
            ))}
          </select>
          <select name="role" required className="rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
            {userRoles.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-2xl bg-[var(--color-ink)] px-5 py-3 text-sm font-semibold text-white">
            Tambah
          </button>
        </form>

        <div className="space-y-3">
          {users.map((item) => (
            <div key={item.id} className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-shell)] p-4">
              <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
                <form action={upsertUserAction} className="grid gap-3 md:grid-cols-5">
                  <input type="hidden" name="id" value={item.id} />
                  <input name="nama" defaultValue={item.nama} className="rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  <input name="username" defaultValue={item.username} className="rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  <input name="password" defaultValue={item.password} className="rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none" />
                  <select name="id_outlet" defaultValue={String(item.id_outlet ?? "")} className="rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none">
                    <option value="">Tanpa outlet</option>
                    {outlets.map((outlet) => (
                      <option key={outlet.id} value={outlet.id}>
                        {outlet.nama}
                      </option>
                    ))}
                  </select>
                  <select name="role" defaultValue={item.role} className="rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 outline-none">
                    {userRoles.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-[var(--color-ink)]">
                    Perbarui
                  </button>
                </form>
                <form action={deleteUserAction}>
                  <input type="hidden" name="id" value={item.id} />
                  <button type="submit" className="rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white">
                    Hapus
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </Card>
      </div>

      <div id="laporan" className="scroll-mt-6">
      <Card title="Generate Laporan">
        <form className="grid gap-4 md:grid-cols-[180px_180px_1fr_auto]">
          <input type="date" name="from" defaultValue={reportFrom} className="rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          <input type="date" name="until" defaultValue={reportUntil} className="rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none" />
          <select name="outlet" defaultValue={reportOutlet} className="rounded-2xl border border-[var(--color-border)] px-4 py-3 outline-none">
            <option value="">Semua outlet</option>
            {outlets.map((outlet) => (
              <option key={outlet.id} value={outlet.nama}>
                {outlet.nama}
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-2xl bg-[var(--color-accent)] px-5 py-3 text-sm font-semibold text-white">
            Terapkan filter
          </button>
        </form>

        <div className="grid gap-4 md:grid-cols-3">
          <Metric label="Transaksi terfilter" value={`${filteredTransactions.length}`} note="Jumlah transaksi pada periode laporan aktif." />
          <Metric label="Sudah dibayar" value={`${dibayarCount}`} note="Transaksi yang status bayarnya sudah lunas." />
          <Metric label="Sedang proses" value={`${prosesCount}`} note="Order yang masih berjalan di outlet." />
        </div>

        <div className="overflow-x-auto rounded-[24px] border border-[var(--color-border)]">
          <table className="min-w-full text-sm">
            <thead className="bg-[var(--color-shell)] text-left text-[var(--color-muted)]">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Outlet</th>
                <th className="px-4 py-3">Detail</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((transaction) => (
                <tr key={transaction.id} className="border-t border-[var(--color-border)] align-top">
                  <td className="px-4 py-4 font-medium text-[var(--color-ink)]">{transaction.kode_invoice}</td>
                  <td className="px-4 py-4 text-[var(--color-muted)]">{relationItem(transaction.tb_member)?.nama ?? "-"}</td>
                  <td className="px-4 py-4 text-[var(--color-muted)]">{relationItem(transaction.tb_outlet)?.nama ?? "-"}</td>
                  <td className="px-4 py-4 text-[var(--color-muted)]">
                    <div className="space-y-1">
                      {transaction.tb_detail_transaksi?.map((detail) => {
                        const item = relationItem(detail.tb_paket);

                        return (
                          <p key={detail.id}>
                            {item?.nama_paket ?? "Paket"} x {detail.qty}
                          </p>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-[var(--color-muted)]">{dateTime(transaction.tgl)}</td>
                  <td className="px-4 py-4 font-medium text-[var(--color-ink)]">{currency(transactionTotal(transaction))}</td>
                  <td className="px-4 py-4">
                    <form action={updateTransactionAction} className="grid gap-2">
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
                      <button type="submit" className="rounded-xl bg-white px-3 py-2 font-semibold text-[var(--color-ink)]">
                        Perbarui
                      </button>
                    </form>
                  </td>
                  <td className="px-4 py-4">
                    <div className="space-y-2">
                      <p className="text-xs text-[var(--color-muted)]">Batas: {dateTime(transaction.batas_waktu)}</p>
                      <form action={deleteTransactionAction}>
                        <input type="hidden" name="id" value={transaction.id} />
                        <button type="submit" className="rounded-xl bg-rose-600 px-3 py-2 text-sm font-semibold text-white">
                          Hapus
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      </div>
    </main>
  );
}
