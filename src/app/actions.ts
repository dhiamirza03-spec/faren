"use server";

import { redirect } from "next/navigation";

import { createSession, deleteSession, getSessionUser } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export type LoginState = {
  error?: string;
};

type UserRow = {
  id: number;
  nama: string;
  username: string;
  role: "admin" | "kasir" | "owner";
  id_outlet: number | null;
  tb_outlet: { nama: string } | { nama: string }[] | null;
};

export async function loginAction(_: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "").trim();

  if (!username || !password) {
    return {
      error: "Username dan password wajib diisi.",
    };
  }

  const { data, error } = await supabase
    .from("tb_user")
    .select("id, nama, username, role, id_outlet, tb_outlet(nama)")
    .eq("username", username)
    .eq("password", password)
    .maybeSingle<UserRow>();

  if (error) {
    return {
      error: `Login gagal: ${error.message}`,
    };
  }

  if (!data) {
    return {
      error: "Username atau password tidak cocok.",
    };
  }

  const outletRelation = Array.isArray(data.tb_outlet) ? data.tb_outlet[0] : data.tb_outlet;

  await createSession({
    id: data.id,
    nama: data.nama,
    username: data.username,
    role: data.role,
    idOutlet: data.id_outlet,
    outletNama: outletRelation?.nama ?? null,
  });

  redirect(`/dashboard/${data.role}?status=success&message=${encodeURIComponent("Login berhasil.")}`);
}

export async function logoutAction() {
  await deleteSession();
  redirect(`/login?status=success&message=${encodeURIComponent("Logout berhasil.")}`);
}

export async function goToHomeAction() {
  const user = await getSessionUser();
  redirect(user ? `/dashboard/${user.role}` : "/login");
}
