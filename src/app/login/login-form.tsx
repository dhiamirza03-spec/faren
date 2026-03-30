"use client";

import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";

import { loginAction, type LoginState } from "@/app/actions";
import { ActionPopup } from "@/components/action-popup";
import { FormField } from "@/components/form-field";

const initialState: LoginState = {};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex w-full items-center justify-center rounded-2xl bg-[var(--color-ink)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--color-ink-strong)] disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "Memproses..." : "Masuk"}
    </button>
  );
}

export function LoginForm() {
  const [state, formAction] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const popupMessage = useMemo(() => state.error?.trim(), [state.error]);

  return (
    <>
      <ActionPopup status={popupMessage ? "error" : undefined} message={popupMessage} />

      <form action={formAction} className="space-y-4">
        <FormField label="Username" className="space-y-2 text-sm font-medium text-[var(--color-ink)]">
          <input
            id="username"
            name="username"
            type="text"
            required
            placeholder="contoh: admin"
            className="w-full rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 text-sm text-[var(--color-ink)] outline-none transition focus:border-[var(--color-accent)] focus:ring-4 focus:ring-[var(--color-accent-soft)]"
          />
        </FormField>

        <FormField label="Password" className="space-y-2 text-sm font-medium text-[var(--color-ink)]">
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              placeholder="Masukkan password"
              className="w-full rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 pr-14 text-sm text-[var(--color-ink)] outline-none transition focus:border-[var(--color-accent)] focus:ring-4 focus:ring-[var(--color-accent-soft)]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute inset-y-2 right-2 rounded-xl px-3 text-sm font-medium text-[var(--color-muted)] transition hover:bg-[var(--color-shell)] hover:text-[var(--color-ink)]"
              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            >
              {showPassword ? "Tutup" : "Lihat"}
            </button>
          </div>
        </FormField>

        <SubmitButton />
      </form>
    </>
  );
}
