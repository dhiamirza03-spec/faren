"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getSessionUser } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const ADMIN_PATH = "/dashboard/admin";

async function requireAdmin() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "admin") {
    redirect(`/dashboard/${user.role}`);
  }

  return user;
}

function toNullableString(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  return text ? text : null;
}

function toNumber(value: FormDataEntryValue | null, fallback = 0) {
  const parsed = Number(String(value ?? "").trim());
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toNullableNumber(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();

  if (!text) {
    return null;
  }

  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

function revalidateAdmin() {
  revalidatePath(ADMIN_PATH);
}

function getRedirectTarget(formData: FormData) {
  const redirectTo = String(formData.get("redirect_to") ?? "").trim();
  return redirectTo || ADMIN_PATH;
}

function redirectWithMessage(
  target: string,
  status: "success" | "error",
  message: string,
): never {
  const params = new URLSearchParams({
    status,
    message,
  });
  redirect(`${target}?${params.toString()}`);
}

function assertSuccess(error: { message: string } | null, successMessage: string, redirectTo: string) {
  if (error) {
    redirectWithMessage(redirectTo, "error", error.message);
  }

  revalidateAdmin();
  redirectWithMessage(redirectTo, "success", successMessage);
}

export async function upsertOutletAction(formData: FormData) {
  await requireAdmin();
  const redirectTo = getRedirectTarget(formData);

  const id = toNullableNumber(formData.get("id"));
  const payload = {
    nama: String(formData.get("nama") ?? "").trim(),
    alamat: toNullableString(formData.get("alamat")),
    tlp: toNullableString(formData.get("tlp")),
  };

  if (!payload.nama) {
    redirectWithMessage(redirectTo, "error", "Nama outlet wajib diisi.");
  }

  if (id) {
    const { error } = await supabase.from("tb_outlet").update(payload).eq("id", id);
    assertSuccess(error, "Outlet berhasil diperbarui.", redirectTo);
  } else {
    const { error } = await supabase.from("tb_outlet").insert(payload);
    assertSuccess(error, "Outlet berhasil ditambahkan.", redirectTo);
  }
}

export async function deleteOutletAction(formData: FormData) {
  await requireAdmin();
  const redirectTo = getRedirectTarget(formData);

  const id = toNullableNumber(formData.get("id"));

  if (!id) {
    redirectWithMessage(redirectTo, "error", "Outlet tidak ditemukan.");
  }

  const { error } = await supabase.from("tb_outlet").delete().eq("id", id);
  assertSuccess(error, "Outlet berhasil dihapus.", redirectTo);
}

export async function createMemberAction(formData: FormData) {
  await requireAdmin();
  const redirectTo = getRedirectTarget(formData);

  const payload = {
    nama: String(formData.get("nama") ?? "").trim(),
    alamat: toNullableString(formData.get("alamat")),
    jenis_kelamin: toNullableString(formData.get("jenis_kelamin")),
    tlp: toNullableString(formData.get("tlp")),
  };

  if (!payload.nama) {
    redirectWithMessage(redirectTo, "error", "Nama pelanggan wajib diisi.");
  }

  const { error } = await supabase.from("tb_member").insert(payload);
  assertSuccess(error, "Pelanggan berhasil didaftarkan.", redirectTo);
}

export async function upsertPackageAction(formData: FormData) {
  await requireAdmin();
  const redirectTo = getRedirectTarget(formData);

  const id = toNullableNumber(formData.get("id"));
  const payload = {
    id_outlet: toNullableNumber(formData.get("id_outlet")),
    jenis: String(formData.get("jenis") ?? "").trim(),
    nama_paket: String(formData.get("nama_paket") ?? "").trim(),
    harga: toNumber(formData.get("harga")),
  };

  if (!payload.id_outlet || !payload.jenis || !payload.nama_paket) {
    redirectWithMessage(redirectTo, "error", "Data paket belum lengkap.");
  }

  if (id) {
    const { error } = await supabase.from("tb_paket").update(payload).eq("id", id);
    assertSuccess(error, "Paket berhasil diperbarui.", redirectTo);
  } else {
    const { error } = await supabase.from("tb_paket").insert(payload);
    assertSuccess(error, "Paket berhasil ditambahkan.", redirectTo);
  }
}

export async function deletePackageAction(formData: FormData) {
  await requireAdmin();
  const redirectTo = getRedirectTarget(formData);

  const id = toNullableNumber(formData.get("id"));

  if (!id) {
    redirectWithMessage(redirectTo, "error", "Paket tidak ditemukan.");
  }

  const { error } = await supabase.from("tb_paket").delete().eq("id", id);
  assertSuccess(error, "Paket berhasil dihapus.", redirectTo);
}

export async function upsertUserAction(formData: FormData) {
  await requireAdmin();
  const redirectTo = getRedirectTarget(formData);

  const id = toNullableNumber(formData.get("id"));
  const payload = {
    nama: String(formData.get("nama") ?? "").trim(),
    username: String(formData.get("username") ?? "").trim(),
    password: String(formData.get("password") ?? "").trim(),
    id_outlet: toNullableNumber(formData.get("id_outlet")),
    role: String(formData.get("role") ?? "").trim(),
  };

  if (!payload.nama || !payload.username || !payload.password || !payload.role) {
    redirectWithMessage(redirectTo, "error", "Data pengguna belum lengkap.");
  }

  if (id) {
    const { error } = await supabase.from("tb_user").update(payload).eq("id", id);
    assertSuccess(error, "Pengguna berhasil diperbarui.", redirectTo);
  } else {
    const { error } = await supabase.from("tb_user").insert(payload);
    assertSuccess(error, "Pengguna berhasil ditambahkan.", redirectTo);
  }
}

export async function deleteUserAction(formData: FormData) {
  await requireAdmin();
  const redirectTo = getRedirectTarget(formData);

  const id = toNullableNumber(formData.get("id"));

  if (!id) {
    redirectWithMessage(redirectTo, "error", "Pengguna tidak ditemukan.");
  }

  const { error } = await supabase.from("tb_user").delete().eq("id", id);
  assertSuccess(error, "Pengguna berhasil dihapus.", redirectTo);
}

function buildInvoiceCode() {
  return `INV-${Date.now()}`;
}

export async function createTransactionAction(formData: FormData) {
  const admin = await requireAdmin();
  const redirectTo = getRedirectTarget(formData);

  const payload = {
    id_outlet: toNullableNumber(formData.get("id_outlet")),
    kode_invoice: toNullableString(formData.get("kode_invoice")) ?? buildInvoiceCode(),
    id_member: toNullableNumber(formData.get("id_member")),
    batas_waktu: toNullableString(formData.get("batas_waktu")),
    biaya_tambahan: toNumber(formData.get("biaya_tambahan")),
    diskon: toNumber(formData.get("diskon")),
    pajak: toNumber(formData.get("pajak")),
    status: String(formData.get("status") ?? "baru").trim() || "baru",
    dibayar: String(formData.get("dibayar") ?? "belum_dibayar").trim() || "belum_dibayar",
    id_user: toNullableNumber(formData.get("id_user")) ?? admin.id,
  };

  const detailPayload = {
    id_paket: toNullableNumber(formData.get("id_paket")),
    qty: toNumber(formData.get("qty"), 1),
    keterangan: toNullableString(formData.get("keterangan")),
  };

  if (!payload.id_outlet || !payload.id_member || !detailPayload.id_paket) {
    redirectWithMessage(redirectTo, "error", "Data transaksi belum lengkap.");
  }

  const transactionInsert = {
    ...payload,
    tgl_bayar: payload.dibayar === "dibayar" ? new Date().toISOString() : null,
  };

  const { data, error } = await supabase
    .from("tb_transaksi")
    .insert(transactionInsert)
    .select("id")
    .single<{ id: number }>();

  if (error) {
    redirectWithMessage(redirectTo, "error", error.message);
  }

  if (!data?.id) {
    redirectWithMessage(redirectTo, "error", "Gagal membuat transaksi.");
  }

  const transactionId = data.id;

  const { error: detailError } = await supabase.from("tb_detail_transaksi").insert({
    id_transaksi: transactionId,
    ...detailPayload,
  });

  assertSuccess(detailError, "Transaksi berhasil ditambahkan.", redirectTo);
}

export async function updateTransactionAction(formData: FormData) {
  await requireAdmin();
  const redirectTo = getRedirectTarget(formData);

  const id = toNullableNumber(formData.get("id"));

  if (!id) {
    redirectWithMessage(redirectTo, "error", "Transaksi tidak ditemukan.");
  }

  const dibayar = String(formData.get("dibayar") ?? "belum_dibayar").trim() || "belum_dibayar";

  const { error } = await supabase
    .from("tb_transaksi")
    .update({
      status: String(formData.get("status") ?? "baru").trim() || "baru",
      dibayar,
      tgl_bayar: dibayar === "dibayar" ? new Date().toISOString() : null,
    })
    .eq("id", id);

  assertSuccess(error, "Transaksi berhasil diperbarui.", redirectTo);
}

export async function deleteTransactionAction(formData: FormData) {
  await requireAdmin();
  const redirectTo = getRedirectTarget(formData);

  const id = toNullableNumber(formData.get("id"));

  if (!id) {
    redirectWithMessage(redirectTo, "error", "Transaksi tidak ditemukan.");
  }

  const { error } = await supabase.from("tb_transaksi").delete().eq("id", id);
  assertSuccess(error, "Transaksi berhasil dihapus.", redirectTo);
}
