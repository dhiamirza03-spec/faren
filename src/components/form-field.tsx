import type { ReactNode } from "react";

type FormFieldProps = {
  label: string;
  children: ReactNode;
  className?: string;
};

export function FormField({ label, children, className }: Readonly<FormFieldProps>) {
  return (
    <label className={className ?? "space-y-2 text-sm text-[var(--color-muted)]"}>
      <span>{label}</span>
      {children}
    </label>
  );
}
