import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { previewExceptions } from "@/lib/faceid";
import { loadSource } from "@/lib/faceid-store";
import { parseParams } from "../params";

// Xem trước toàn bộ dòng lịch sử của các user ngoại lệ cùng việc dự kiến làm
// với từng dòng (dời giờ / xóa / giữ nguyên) — người dùng chọn dòng nào áp dụng.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : "";
  const src = await loadSource(token);
  if (!src) return jsonError("Phiên tải file đã hết hạn — hãy tải lại file", 410);
  return NextResponse.json({ employees: previewExceptions(src.rows, parseParams(body)) });
}
