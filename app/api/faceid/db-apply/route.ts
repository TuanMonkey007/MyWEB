import { jsonError } from "@/lib/api";
import { loadSource } from "@/lib/faceid-store";
import { applyShiftsToDb, collectShiftOps } from "@/lib/zkbio";
import { parseParams } from "../params";

export const runtime = "nodejs";

// Áp các mốc "dời giờ" (đi muộn/về sớm của user ngoại lệ) THẲNG vào DB ZKBio.
// Dùng lại dữ liệu đã nạp qua /api/faceid/db-source (token), trừ các dòng người
// dùng chọn "để nguyên" (skipRows), rồi UPDATE event_time theo id trong 1
// transaction (có backup ở acc_transaction_edit_log). KHÔNG xóa dòng nào.
// Stream log ra client (NDJSON) giống /api/faceid/process.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : "";
  const src = await loadSource(token);
  if (!src)
    return jsonError("Phiên dữ liệu đã hết hạn — hãy bấm \"Nạp từ DB\" lại", 410);

  const params = parseParams(body);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) =>
        controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
      const log = (msg: string) => send({ log: msg });
      try {
        if (params.exceptionIds.length === 0) {
          send({ error: "Chưa chọn user ngoại lệ nào để dời giờ" });
          return;
        }
        const ops = collectShiftOps(src.rows, params);
        log(`Tìm thấy ${ops.length.toLocaleString("vi-VN")} mốc cần dời giờ.`);
        if (ops.length > 0) log("Đang ghi vào DB ZKBio (có sao lưu giá trị cũ)...");
        const { updated, missing } = await applyShiftsToDb(ops, log);
        log("────────────────────────────────────");
        log(`Đã cập nhật : ${updated.toLocaleString("vi-VN")} dòng`);
        if (missing > 0) log(`Bỏ qua      : ${missing.toLocaleString("vi-VN")} dòng (không thấy id)`);
        log("✓ Hoàn tất! Bấm \"Làm mới\" trong ZKBio để thấy giờ mới.");
        send({ done: true, updated, missing });
      } catch (e) {
        send({ error: e instanceof Error ? e.message : "Lỗi ghi DB" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
