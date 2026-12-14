// Lưu tạm file FaceID (nguồn upload + kết quả) trong UPLOAD_DIR/faceid,
// dọn tự động sau TTL để không phình đĩa.
import { mkdir, readdir, readFile, stat, unlink, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { readRows, type Row } from "./faceid";

const TTL_MS = 60 * 60 * 1000; // giữ 1 giờ

function faceidDir(): string {
  return path.resolve(process.cwd(), process.env.UPLOAD_DIR || "./uploads", "faceid");
}

export async function saveTemp(buffer: Buffer, suffix: string): Promise<string> {
  const dir = faceidDir();
  await mkdir(dir, { recursive: true });
  await cleanupOld(dir);
  const token = randomUUID();
  await writeFile(path.join(dir, `${token}.${suffix}`), buffer);
  return token;
}

export function tempPath(token: string, suffix: string): string | null {
  const safe = path.basename(token);
  if (safe !== token || !/^[\w-]+$/.test(safe)) return null;
  return path.join(faceidDir(), `${safe}.${suffix}`);
}

export async function deleteTemp(token: string, suffix: string) {
  const p = tempPath(token, suffix);
  if (p) await unlink(p).catch(() => {});
}

async function cleanupOld(dir: string) {
  const now = Date.now();
  for (const f of await readdir(dir).catch(() => [])) {
    const fp = path.join(dir, f);
    const s = await stat(fp).catch(() => null);
    if (s && now - s.mtimeMs > TTL_MS) await unlink(fp).catch(() => {});
  }
}

// ---------- Cache dữ liệu đã đọc của file nguồn ----------
// Màn hình xem trước gọi lại nhiều lần mỗi khi đổi lựa chọn/tham số; đọc lại
// Excel mỗi lần rất chậm với file lớn nên giữ bản đã parse trong bộ nhớ.
// Luôn trả bản sao vì pipeline sửa trực tiếp các dòng.
type Parsed = { rows: Row[]; columns: string[] };
const CACHE_MAX = 3;
const cache = new Map<string, { at: number; data: Parsed }>();

export function primeSource(token: string, data: Parsed) {
  cache.delete(token);
  cache.set(token, { at: Date.now(), data: structuredClone(data) });
  while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value!);
}

export async function loadSource(token: string): Promise<Parsed | null> {
  const hit = cache.get(token);
  if (hit && Date.now() - hit.at < TTL_MS) return structuredClone(hit.data);
  const p = tempPath(token, "src");
  if (!p) return null;
  const buffer = await readFile(p).catch(() => null);
  if (!buffer) return null;
  const data = await readRows(buffer);
  primeSource(token, data);
  return structuredClone(data);
}
