import { getSessionUser } from "@/lib/auth";
import { formatRole } from "@/lib/utils";

type RoleDashboardProps = {
  title: string;
  intro: string;
  highlights: Array<{
    label: string;
    value: string;
    note: string;
  }>;
  checklist: string[];
};

export async function RoleDashboard({
  title,
  intro,
  highlights,
  checklist,
}: RoleDashboardProps) {
  const user = await getSessionUser();

  return (
    <main className="space-y-6">
      <section className="rounded-[30px] border border-[var(--color-border)] bg-white p-6 shadow-[0_18px_50px_rgba(17,62,84,0.08)] sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-[var(--color-accent)]">
              Dashboard {formatRole(user?.role ?? "")}
            </p>
            <div>
              <h2 className="text-3xl font-semibold text-[var(--color-ink)]">{title}</h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--color-muted)]">
                {intro}
              </p>
            </div>
          </div>

          <div className="rounded-[24px] bg-[var(--color-shell)] px-5 py-4 text-sm text-[var(--color-muted)]">
            <p className="font-medium text-[var(--color-ink)]">Outlet aktif</p>
            <p className="mt-1">{user?.outletNama ?? "Belum dipilih"}</p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {highlights.map((item) => (
          <article
            key={item.label}
            className="rounded-[26px] border border-[var(--color-border)] bg-white p-6 shadow-[0_18px_50px_rgba(17,62,84,0.06)]"
          >
            <p className="text-sm text-[var(--color-muted)]">{item.label}</p>
            <p className="mt-4 text-3xl font-semibold text-[var(--color-ink)]">{item.value}</p>
            <p className="mt-3 text-sm leading-7 text-[var(--color-muted)]">{item.note}</p>
          </article>
        ))}
      </section>

      <section className="rounded-[30px] border border-[var(--color-border)] bg-white p-6 shadow-[0_18px_50px_rgba(17,62,84,0.06)] sm:p-8">
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-[var(--color-accent)]">
              Fokus Hari Ini
            </p>
            <h3 className="mt-2 text-2xl font-semibold text-[var(--color-ink)]">
              Halaman awal khusus untuk role {user?.role}
            </h3>
          </div>

          <div className="grid gap-3">
            {checklist.map((item) => (
              <div
                key={item}
                className="flex items-start gap-3 rounded-2xl bg-[var(--color-shell)] px-4 py-4 text-sm leading-7 text-[var(--color-muted)]"
              >
                <span className="mt-1 h-2.5 w-2.5 rounded-full bg-[var(--color-accent)]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
