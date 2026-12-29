// Kết nối tới Postgres của ZKBio CVAccess (database "biosecurity-boot"), TÁCH
// riêng khỏi Prisma/SQLite của app. Dùng cho module FaceID: đọc log ra/vào từ
// bảng acc_transaction thay cho import Excel, và áp "dời giờ" (đi muộn/về sớm)
// thẳng vào DB bằng UPDATE event_time theo khóa chính id.
//
// AN TOÀN:
// - CHỈ UPDATE event_time, KHÔNG xóa dòng nào.
// - Mỗi lần áp chạy trong 1 transaction; chép giá trị cũ vào bảng
//   acc_transaction_edit_log (tự tạo nếu chưa có) để hoàn tác được.
// - Nên trỏ ZKBIO_DATABASE_URL vào user DB riêng chỉ có quyền
//   SELECT, UPDATE trên acc_transaction (không dùng root).
import { Pool } from "pg";
import {
  chuanHoaId,
  dedup,
  excludeByIds,
  planExceptions,
  type ProcessParams,
  type Row,
} from "./faceid";

// ---------- Pool (khởi tạo trễ, dùng lại) ----------
let pool: Pool | null = null;
export function zkbioPool(): Pool {
  if (!pool) {
    const url = process.env.ZKBIO_DATABASE_URL;
    if (!url)
      throw new Error(
        "Chưa cấu hình ZKBIO_DATABASE_URL trong .env — không kết nối được DB ZKBio"
      );
    pool = new Pool({
      connectionString: url,
      max: 4,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 8_000,
    });
  }
  return pool;
}

// ---------- Tên cột mà pipeline faceid dùng (phải khớp readRows) ----------
const N = (s: string) => s.normalize("NFC");
const K = {
  gio: N("Giờ"),
  id: N("ID nhân sự"),
  diem: N("Điểm sự kiện"),
  mota: N("Mô tả sự kiện"),
  khuvuc: N("Tên khu vực"),
  thietbi: N("Tên thiết bị"),
  sothe: N("Số thẻ"),
  phong: N("Tên phòng ban"),
  ho: N("Họ"),
  ten: N("Tên"),
  hoten: N("Họ và Tên"),
};

// ---------- Định dạng thời gian cục bộ (không timezone) ----------
const pad = (n: number) => String(n).padStart(2, "0");
function fmtDateTime(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
function fmtDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function fmtHMS(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
// "YYYY-MM-DD HH:MM:SS" (giờ tường, cục bộ) -> Date
function parseLocal(text: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(text.trim());
  if (!m) return null;
  return new Date(
    Number(m[1]), Number(m[2]) - 1, Number(m[3]),
    Number(m[4]), Number(m[5]), Number(m[6] ?? "0")
  );
}

// ---------- Đọc log ra/vào từ DB (thay bước import Excel) ----------
export type DbRange = { from: string; to: string }; // "YYYY-MM-DD HH:MM:SS" cục bộ

export async function readRowsFromDb(
  range: DbRange
): Promise<{ rows: Row[]; columns: string[] }> {
  const sql = `
    SELECT id,
           to_char(event_time, 'YYYY-MM-DD HH24:MI:SS') AS gio,
           pin, name, last_name, event_point_name, event_name,
           area_name, dev_alias, card_no, dept_name
      FROM acc_transaction
     WHERE event_time >= $1::timestamp
       AND event_time <  $2::timestamp
     ORDER BY pin, event_time, id`;
  const res = await zkbioPool().query(sql, [range.from, range.to]);

  const columns = [
    K.gio, K.id, K.diem, K.mota, K.khuvuc, K.thietbi, K.sothe, K.phong, K.ho, K.ten,
  ];
  const rows: Row[] = res.rows.map((r, i) => {
    const gioStr = r.gio ? String(r.gio) : "";
    const v: Record<string, string> = {
      [K.gio]: gioStr,
      [K.id]: N(String(r.pin ?? "")),
      [K.diem]: N(String(r.event_point_name ?? "")),
      [K.mota]: N(String(r.event_name ?? "")),
      [K.khuvuc]: N(String(r.area_name ?? "")),
      [K.thietbi]: N(String(r.dev_alias ?? "")),
      [K.sothe]: N(String(r.card_no ?? "")),
      [K.phong]: N(String(r.dept_name ?? "")),
      [K.ho]: N(String(r.last_name ?? "")),
      [K.ten]: N(String(r.name ?? "")),
    };
    return { v, gio: gioStr ? parseLocal(gioStr) : null, idx: i, dbId: String(r.id) };
  });
  return { rows, columns };
}

// ---------- Gom các mốc cần DỜI GIỜ (bỏ qua mọi hành động xóa) ----------
export type ShiftOp = {
  dbId: string;
  pin: string;
  name: string;
  ngay: string;
  loai: string;
  oldHMS: string; // "HH:MM:SS" (hiển thị)
  newGio: string; // "YYYY-MM-DD HH:MM:SS" (ghi DB)
};

export function collectShiftOps(rows: Row[], params: ProcessParams): ShiftOp[] {
  const exceptionSet = new Set(params.exceptionIds.map(chuanHoaId).filter(Boolean));
  if (exceptionSet.size === 0) return [];
  const excludeSet = new Set(params.excludeIds.map(chuanHoaId).filter(Boolean));

  // Cùng tiền xử lý như bản xem trước: loại ID → lọc trùng → lập kế hoạch ngoại lệ
  const afterExclude = excludeByIds(rows, excludeSet).rows;
  const kept = dedup(afterExclude, params.dedupWindowSeconds).rows;
  const plan = planExceptions(
    kept,
    exceptionSet,
    params.shiftStart,
    params.shiftEnd,
    params.breakWindows,
    params.exceptionWindowMinutes
  );

  const skip = new Set(params.skipRows);
  const ops: ShiftOp[] = [];
  for (const [row, p] of plan) {
    if (p.action !== "shift") continue; // CHỈ dời giờ, không đụng tới dòng "delete"
    if (skip.has(row.idx)) continue; // người dùng chọn "để nguyên"
    if (!row.dbId || !row.gio) continue;
    ops.push({
      dbId: row.dbId,
      pin: chuanHoaId(row.v[K.id] ?? ""),
      name: (row.v[K.hoten] ?? `${row.v[K.ho] ?? ""} ${row.v[K.ten] ?? ""}`).trim(),
      ngay: fmtDate(row.gio),
      loai: p.loai,
      oldHMS: fmtHMS(row.gio),
      newGio: fmtDateTime(p.newGio),
    });
  }
  return ops;
}

// ---------- Áp các mốc dời giờ vào DB (transaction + backup) ----------
export type LogFn = (msg: string) => void;

export async function applyShiftsToDb(
  ops: ShiftOp[],
  log: LogFn
): Promise<{ updated: number; missing: number }> {
  if (ops.length === 0) {
    log("Không có mốc giờ nào cần dời.");
    return { updated: 0, missing: 0 };
  }
  const client = await zkbioPool().connect();
  let updated = 0;
  let missing = 0;
  try {
    // Tạo bảng backup NGOÀI transaction: nếu user DB không có quyền CREATE thì
    // bỏ qua (giả định bảng đã được tạo sẵn bằng root). Lỗi ở đây không làm
    // hỏng phần UPDATE phía dưới.
    await client
      .query(`
        CREATE TABLE IF NOT EXISTS acc_transaction_edit_log (
          edit_time       timestamptz DEFAULT now(),
          acc_id          varchar,
          pin             varchar,
          old_event_time  timestamp,
          new_event_time  timestamp,
          reason          varchar
        )`)
      .catch(() => {});

    await client.query("BEGIN");

    for (const op of ops) {
      // Lấy giá trị cũ ngay trước khi sửa (FOR UPDATE khóa dòng) rồi UPDATE
      const r = await client.query(
        `UPDATE acc_transaction AS t
            SET event_time = $1::timestamp
           FROM (SELECT id, event_time AS old_time
                   FROM acc_transaction WHERE id = $2 FOR UPDATE) AS o
          WHERE t.id = o.id
          RETURNING to_char(o.old_time, 'YYYY-MM-DD HH24:MI:SS') AS old_time`,
        [op.newGio, op.dbId]
      );
      if (r.rowCount === 1) {
        await client.query(
          `INSERT INTO acc_transaction_edit_log
             (acc_id, pin, old_event_time, new_event_time, reason)
           VALUES ($1, $2, $3::timestamp, $4::timestamp, $5)`,
          [op.dbId, op.pin, r.rows[0].old_time, op.newGio, op.loai]
        );
        updated++;
        log(
          `   ✓ ID ${op.pin}${op.name ? " | " + op.name : ""} | ${op.ngay} | ${op.loai}: ${op.oldHMS} → ${op.newGio.slice(11)}`
        );
      } else {
        missing++;
        log(`   ⚠ Không thấy dòng id=${op.dbId} (ID ${op.pin}) — bỏ qua`);
      }
    }

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  return { updated, missing };
}

// Kiểm tra kết nối nhanh (dùng cho nút test nếu cần)
export async function pingZkbio(): Promise<{ ok: boolean; now?: string; error?: string }> {
  try {
    const r = await zkbioPool().query("SELECT now() AS now");
    return { ok: true, now: String(r.rows[0]?.now ?? "") };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Lỗi kết nối" };
  }
}
