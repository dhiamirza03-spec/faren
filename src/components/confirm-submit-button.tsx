"use client";

import { useRef, useState } from "react";

type ConfirmSubmitButtonProps = {
  label: string;
  confirmTitle: string;
  confirmMessage: string;
  className: string;
  confirmLabel?: string;
  cancelLabel?: string;
};

export function ConfirmSubmitButton({
  label,
  confirmTitle,
  confirmMessage,
  className,
  confirmLabel = "Ya, lanjutkan",
  cancelLabel = "Batal",
}: Readonly<ConfirmSubmitButtonProps>) {
  const [open, setOpen] = useState(false);
  const submitRef = useRef<HTMLButtonElement>(null);

  const submit = () => {
    setOpen(false);
    submitRef.current?.form?.requestSubmit(submitRef.current);
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {label}
      </button>
      <button ref={submitRef} type="submit" hidden aria-hidden="true" tabIndex={-1} />

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(9,25,35,0.45)] px-4">
          <div className="w-full max-w-md rounded-[28px] border border-black/5 bg-white p-6 shadow-[0_24px_80px_rgba(9,25,35,0.2)]">
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-[var(--color-accent)]">
              Konfirmasi Aksi
            </p>
            <h3 className="mt-3 text-2xl font-semibold text-[var(--color-ink)]">
              {confirmTitle}
            </h3>
            <p className="mt-3 text-sm leading-7 text-[var(--color-muted)]">
              {confirmMessage}
            </p>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-2xl border border-[var(--color-border)] px-4 py-3 text-sm font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-shell)]"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={submit}
                className="rounded-2xl bg-[var(--color-ink)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--color-ink-strong)]"
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
