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

function ascii(text: string) {
  return text.replace(/[^\x20-\x7E]/g, "?").slice(0, 90);
}

function buildPdf(lines: string[]) {
  const content = [
    "BT",
    "/F1 12 Tf",
    "50 780 Td",
    ...lines.flatMap((line, index) => {
      const safe = ascii(line).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
      if (index === 0) {
        return [`(${safe}) Tj`];
      }
      return ["0 -18 Td", `(${safe}) Tj`];
    }),
    "ET",
  ].join("\n");

  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
    `4 0 obj << /Length ${content.length} >> stream\n${content}\nendstream endobj`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];

  for (const object of objects) {
    offsets.push(pdf.length);
    pdf += `${object}\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((offset) => `${offset.toString().padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return Buffer.from(pdf, "binary");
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

  const lines = [
    "Laporan Laundry",
    `Filter outlet: ${outletFilter || "Semua outlet"}`,
    `Filter tanggal: ${from || "-"} s/d ${until || "-"}`,
    `Total data: ${rows.length}`,
    "------------------------------",
    ...rows.slice(0, 28).map((transaction) => {
      const member = relationItem(transaction.tb_member)?.nama ?? "-";
      const outlet = relationItem(transaction.tb_outlet)?.nama ?? "-";
      return `${transaction.kode_invoice} | ${member} | ${outlet} | ${transaction.status} | ${transaction.dibayar} | ${transactionTotal(transaction)}`;
    }),
  ];

  const pdf = buildPdf(lines);

  return new NextResponse(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="laporan-laundry.pdf"',
    },
  });
}
