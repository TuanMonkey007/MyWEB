import { DEFAULTS, type ProcessParams } from "@/lib/faceid";

// Đọc tham số xử lý từ body JSON (dùng chung cho xem trước và chạy thật)
export function parseParams(body: Record<string, unknown> | null): ProcessParams {
  const b = body ?? {};
  const list = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);
  const str = (v: unknown, d: string) => (typeof v === "string" && v ? v : d);
  return {
    excludeIds: list(b.excludeIds),
    exceptionIds: list(b.exceptionIds),
    dedupWindowSeconds: Number(b.dedupWindowSeconds) || DEFAULTS.dedupWindowSeconds,
    shiftStart: str(b.shiftStart, DEFAULTS.shiftStart),
    shiftEnd: str(b.shiftEnd, DEFAULTS.shiftEnd),
    breakWindows: str(b.breakWindows, DEFAULTS.breakWindows),
    exceptionWindowMinutes: Number(b.exceptionWindowMinutes) || DEFAULTS.exceptionWindowMinutes,
    skipRows: Array.isArray(b.skipRows) ? b.skipRows.map(Number).filter(Number.isInteger) : [],
  };
}
