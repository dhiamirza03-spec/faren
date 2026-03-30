import { NextResponse } from "next/server";

import { getSessionUser } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

function relationItem<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function transactionTotal(transaction: {
  biaya_tambahan: number;
  diskon: number;
  pajak: number;
  tb_detail_transaksi?: Array<{
    qty: number;
    tb_paket: { harga: number } | { harga: number }[] | null;
  }> | null;
}) {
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

export async function GET(request: Request) {
  const user = await getSessionUser();

  if (!user || user.role !== "admin") {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const url = new URL(request.url);
  const from = url.searchParams.get("from") ?? "";
  const until = url.searchParams.get("until") ?? "";
  const outletFilter = url.searchParams.get("outlet") ?? "";

  const { data, error } = await supabase
    .from("tb_transaksi")
    .select(
      "kode_invoice, tgl, status, dibayar, biaya_tambahan, diskon, pajak, tb_member(nama), tb_outlet(nama), tb_detail_transaksi(qty, tb_paket(nama_paket, harga))",
    )
    .order("tgl", { ascending: false });

  if (error) {
    return new NextResponse(error.message, { status: 500 });
  }

  const rows = (data ?? []).filter((transaction) => {
    const byDate = inDateRange(transaction.tgl, from, until);
    const outletName = relationItem(transaction.tb_outlet)?.nama ?? "";
    const byOutlet = outletFilter ? outletName === outletFilter : true;
    return byDate && byOutlet;
  });

  const csvRows = [
    ["Invoice", "Tanggal", "Member", "Outlet", "Status", "Dibayar", "Total"],
    ...rows.map((transaction) => [
      transaction.kode_invoice,
      transaction.tgl,
      relationItem(transaction.tb_member)?.nama ?? "-",
      relationItem(transaction.tb_outlet)?.nama ?? "-",
      transaction.status,
      transaction.dibayar,
      String(transactionTotal(transaction)),
    ]),
  ];

  const csv = csvRows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="laporan-laundry.csv"',
    },
  });
}
