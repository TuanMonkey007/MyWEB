import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { jsonError } from "@/lib/api";
import { listPersonnel } from "@/lib/faceid";
import { primeSource } from "@/lib/faceid-store";
import { readRowsFromDb } from "@/lib/zkbio";

export const runtime = "nodejs";

// Nạp log ra/vào trực tiếp từ DB ZKBio (acc_transaction) theo khoảng thời gian,
// thay cho bước upload Excel. Trả danh sách nhân sự + token để các bước sau
// (xem trước / áp vào DB) dùng lại dữ liệu đã đọc (giữ trong cache 1 giờ).
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const from = typeof body?.from === "string" ? body.from.trim() : "";
  const to = typeof body?.to === "string" ? body.to.trim() : "";
  if (!from || !to) return jsonError("Thiếu khoảng thời gian (from / to)");
  if (from >= to) return jsonError("Mốc bắt đầu phải trước mốc kết thúc");

  // "YYYY-MM-DDTHH:MM" (datetime-local) -> "YYYY-MM-DD HH:MM:SS"
  const norm = (s: string) => {
    const t = s.replace("T", " ");
    return t.length === 16 ? `${t}:00` : t;
  };

  try {
    const { rows, columns } = await readRowsFromDb({ from: norm(from), to: norm(to) });
    const personnel = listPersonnel(rows);
    const token = randomUUID();
    primeSource(token, { rows, columns });
    return NextResponse.json({
      token,
      source: "db",
      fileName: `ZKBio ${from} → ${to}`,
      rowCount: rows.length,
      columns,
      personnel,
      from,
      to,
    });
  } catch (e) {
    return jsonError(
      e instanceof Error ? e.message : "Không đọc được dữ liệu từ DB ZKBio",
      502
    );
  }
}
