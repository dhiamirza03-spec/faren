"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type ActionPopupProps = {
  status?: "success" | "error";
  message?: string;
  onClose?: () => void;
};

export function ActionPopup({ status, message, onClose }: Readonly<ActionPopupProps>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);

  const payload = useMemo(() => {
    if (status && message) {
      return { status, message };
    }

    const queryStatus = searchParams.get("status");
    const queryMessage = searchParams.get("message");

    if (!queryStatus || !queryMessage) {
      return null;
    }

    return { status: queryStatus, message: queryMessage };
  }, [message, searchParams, status]);

  const popupKey = payload ? `${payload.status}:${payload.message}` : null;

  if (!payload || dismissedKey === popupKey) {
    return null;
  }

  const close = () => {
    if (status && message) {
      setDismissedKey(`${status}:${message}`);
      onClose?.();
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    params.delete("status");
    params.delete("message");
    setDismissedKey(`${payload.status}:${payload.message}`);
    router.replace(params.toString() ? `${pathname}?${params.toString()}` : pathname);
    onClose?.();
  };

  const isSuccess = payload.status === "success";

  return (
    <div className="fixed right-4 top-4 z-50 w-full max-w-sm rounded-[24px] border border-black/5 bg-white p-4 shadow-[0_18px_50px_rgba(17,62,84,0.18)]">
      <div className="flex items-start gap-3">
        <div
          className={`mt-1 h-3 w-3 rounded-full ${
            isSuccess ? "bg-emerald-500" : "bg-rose-500"
          }`}
        />
        <div className="flex-1">
          <p className="text-sm font-semibold text-[var(--color-ink)]">
            {isSuccess ? "Berhasil" : "Gagal"}
          </p>
          <p className="mt-1 text-sm leading-6 text-[var(--color-muted)]">{payload.message}</p>
        </div>
        <button
          type="button"
          onClick={close}
          className="rounded-full px-2 py-1 text-sm text-[var(--color-muted)] transition hover:bg-[var(--color-shell)]"
        >
          x
        </button>
      </div>
    </div>
  );
}
