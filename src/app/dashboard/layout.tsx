import { redirect } from "next/navigation";

import { getSessionUser } from "@/lib/auth";
import { ActionPopup } from "@/components/action-popup";
import { DashboardSidebar } from "@/components/dashboard-sidebar";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-[var(--color-shell)] text-[var(--color-ink)]">
      <ActionPopup />
      <div className="mx-auto flex min-h-screen max-w-[1800px] flex-col px-3 py-4 sm:px-4 lg:flex-row lg:items-start lg:gap-5 lg:px-5 lg:py-6">
        <DashboardSidebar user={user} />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}

