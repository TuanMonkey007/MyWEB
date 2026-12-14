import { jsonError } from "@/lib/api";
import { runPipeline } from "@/lib/faceid";
import { loadSource, saveTemp } from "@/lib/faceid-store";
import { parseParams } from "../params";

// Xử lý file và STREAM log ra client (mỗi dòng 1 JSON, ngăn cách \n).
// Dòng cuối: {"done":true,"resultToken":...,"fileName":...} để tải kết quả.
// File nguồn KHÔNG xóa sau khi chạy: người dùng có thể đổi lựa chọn dòng rồi
// chạy lại; file tạm tự dọn sau 1 giờ (faceid-store).
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : "";
  const src = await loadSource(token);
  if (!src) return jsonError("Phiên tải file đã hết hạn — hãy tải lại file", 410);

  const params = parseParams(body);
  const outputName =
    typeof body.outputName === "string" && body.outputName.trim()
      ? body.outputName.trim().replace(/[\\/]/g, "")
      : "ket_qua.xlsx";

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
      const log = (msg: string) => send({ log: msg });
      try {
        const buffer = await runPipeline(src.rows, src.columns, params, log);
        const resultToken = await saveTemp(buffer, "out");
        const fileName = outputName.toLowerCase().endsWith(".xlsx") ? outputName : `${outputName}.xlsx`;
        send({ done: true, resultToken, fileName });
      } catch (e) {
        send({ error: e instanceof Error ? e.message : "Lỗi xử lý" });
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
