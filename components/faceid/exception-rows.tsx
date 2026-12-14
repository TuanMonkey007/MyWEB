"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Loader2, UserCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Lịch sử của từng nhân sự ngoại lệ: mọi dòng chấm công kèm việc dự kiến làm
 * (dời giờ / xóa / giữ nguyên / trùng). Dòng có việc cần làm có ô chọn: bỏ chọn
 * = để nguyên dòng đó khi chạy xử lý.
 */

export type PreviewAction = "keep" | "shift" | "delete" | "dup";
export type PreviewRow = {
  key: number;
  gio: string;
  diem: string;
  action: PreviewAction;
  newGio?: string;
  note?: string;
};
export type PreviewEmployee = { id: string; name: string; excluded: boolean; rows: PreviewRow[] };

const WEEKDAYS = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

function dayLabel(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y) return "Không rõ ngày";
  const wd = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  return `${wd}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
}

const actionable = (r: PreviewRow) => r.action === "shift" || r.action === "delete";

export function ExceptionRows({
  employees,
  loading,
  skip,
  onSkipChange,
}: {
  employees: PreviewEmployee[] | null;
  loading: boolean;
  skip: Set<number>;
  onSkipChange: (next: Set<number>) => void;
}) {
  const [onlyActionable, setOnlyActionable] = useState(false);

  const totals = useMemo(() => {
    let todo = 0;
    let kept = 0;
    for (const e of employees ?? [])
      for (const r of e.rows)
        if (actionable(r)) {
          if (skip.has(r.key)) kept++;
          else todo++;
        }
    return { todo, kept };
  }, [employees, skip]);

  // Bật/tắt một nhóm dòng: nếu còn dòng nào đang xử lý thì chuyển cả nhóm sang
  // "để nguyên", ngược lại chọn xử lý lại cả nhóm.
  function setGroup(rows: PreviewRow[], process: boolean) {
    const next = new Set(skip);
    for (const r of rows) {
      if (!actionable(r)) continue;
      if (process) next.delete(r.key);
      else next.add(r.key);
    }
    onSkipChange(next);
  }
  function toggleRow(r: PreviewRow) {
    const next = new Set(skip);
    if (next.has(r.key)) next.delete(r.key);
    else next.add(r.key);
    onSkipChange(next);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <UserCog className="size-4 text-amber-500" /> Lịch sử nhân sự ngoại lệ
          {loading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        </CardTitle>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold">
            Sẽ xử lý <b className="text-amber-600 dark:text-amber-400">{totals.todo}</b> dòng · để nguyên{" "}
            <b>{totals.kept}</b>
          </span>
          <label className="flex cursor-pointer items-center gap-1.5 text-muted-foreground">
            <input
              type="checkbox"
              className="accent-primary"
              checked={onlyActionable}
              onChange={(e) => setOnlyActionable(e.target.checked)}
            />
            Chỉ hiện dòng có thể xử lý
          </label>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          Tích chọn dòng muốn xử lý. Dòng bỏ chọn sẽ <b>để nguyên</b> như dữ liệu gốc (không dời giờ, không xóa).
          Dòng &quot;giữ nguyên&quot; vốn không cần sửa; dòng &quot;trùng&quot; luôn bị lọc theo cửa sổ lọc trùng.
        </p>
        {!employees && loading && <div className="py-6 text-center text-sm text-muted-foreground">Đang tính...</div>}
        {employees?.map((e, i) => (
          <EmployeeBlock
            key={e.id}
            employee={e}
            defaultOpen={i === 0}
            skip={skip}
            onlyActionable={onlyActionable}
            onToggle={toggleRow}
            onGroup={setGroup}
          />
        ))}
      </CardContent>
    </Card>
  );
}

function EmployeeBlock({
  employee: e,
  defaultOpen,
  skip,
  onlyActionable,
  onToggle,
  onGroup,
}: {
  employee: PreviewEmployee;
  defaultOpen: boolean;
  skip: Set<number>;
  onlyActionable: boolean;
  onToggle: (r: PreviewRow) => void;
  onGroup: (rows: PreviewRow[], process: boolean) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);

  const count = { shift: 0, delete: 0, keep: 0, dup: 0, skipped: 0 };
  for (const r of e.rows) {
    count[r.action]++;
    if (actionable(r) && skip.has(r.key)) count.skipped++;
  }
  const act = count.shift + count.delete;

  const days = new Map<string, PreviewRow[]>();
  for (const r of e.rows) {
    if (onlyActionable && !actionable(r)) continue;
    const d = r.gio.slice(0, 10);
    const arr = days.get(d);
    if (arr) arr.push(r);
    else days.set(d, [r]);
  }

  return (
    <div className="rounded-lg border">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
          aria-expanded={open}
        >
          <ChevronDown className={cn("size-4 shrink-0 transition-transform", !open && "-rotate-90")} />
          <span className="font-mono text-xs text-muted-foreground">{e.id}</span>
          <span className="truncate text-sm font-semibold">{e.name || "(không tên)"}</span>
          <span className="shrink-0 text-xs text-muted-foreground">{e.rows.length} dòng</span>
        </button>
        {e.excluded ? (
          <span className="text-xs text-red-500">Đang chọn &quot;Loại&quot; — toàn bộ dòng bị bỏ</span>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5 text-xs">
              <Chip className="bg-amber-500/15 text-amber-700 dark:text-amber-400">{count.shift} dời giờ</Chip>
              <Chip className="bg-red-500/15 text-red-600 dark:text-red-400">{count.delete} xóa</Chip>
              <Chip className="bg-muted text-muted-foreground">{count.keep} giữ nguyên</Chip>
              {count.dup > 0 && <Chip className="bg-muted text-muted-foreground">{count.dup} trùng</Chip>}
              {count.skipped > 0 && (
                <Chip className="bg-sky-500/15 text-sky-700 dark:text-sky-400">{count.skipped} để nguyên</Chip>
              )}
            </div>
            {act > 0 && (
              <div className="flex gap-1.5">
                <Button size="xs" variant="outline" onClick={() => onGroup(e.rows, true)}>
                  Xử lý tất cả
                </Button>
                <Button size="xs" variant="outline" onClick={() => onGroup(e.rows, false)}>
                  Để nguyên tất cả
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {open && !e.excluded && (
        <div className="max-h-[28rem] overflow-y-auto border-t">
          {days.size === 0 && (
            <div className="px-3 py-4 text-center text-xs text-muted-foreground">Không có dòng nào cần xử lý.</div>
          )}
          {[...days.entries()].map(([d, rows]) => {
            const dayAct = rows.filter(actionable);
            const dayOn = dayAct.filter((r) => !skip.has(r.key)).length;
            return (
              <div key={d}>
                <div className="sticky top-0 z-10 flex items-center gap-2 border-b bg-muted/80 px-3 py-1.5 text-xs font-semibold backdrop-blur">
                  {dayAct.length > 0 ? (
                    <input
                      type="checkbox"
                      className="accent-primary"
                      checked={dayOn === dayAct.length}
                      ref={(el) => {
                        if (el) el.indeterminate = dayOn > 0 && dayOn < dayAct.length;
                      }}
                      onChange={() => onGroup(dayAct, dayOn < dayAct.length)}
                      aria-label={`Chọn cả ngày ${dayLabel(d)}`}
                    />
                  ) : (
                    <span className="inline-block w-[13px]" />
                  )}
                  {dayLabel(d)}
                  <span className="font-normal text-muted-foreground">· {rows.length} dòng</span>
                </div>
                <table className="w-full text-xs">
                  <tbody>
                    {rows.map((r) => (
                      <RowLine key={r.key} r={r} skipped={skip.has(r.key)} onToggle={onToggle} />
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function RowLine({ r, skipped, onToggle }: { r: PreviewRow; skipped: boolean; onToggle: (r: PreviewRow) => void }) {
  const can = actionable(r);
  const on = can && !skipped;
  const time = r.gio.slice(11);
  return (
    <tr
      onClick={can ? () => onToggle(r) : undefined}
      className={cn(
        "border-b last:border-b-0",
        can && "cursor-pointer hover:bg-accent/50",
        r.action === "dup" && "opacity-50"
      )}
      title={`Dòng ${r.key} trong file gốc`}
    >
      <td className="w-8 py-1.5 pl-3">
        {can && (
          <input
            type="checkbox"
            className="accent-primary"
            checked={on}
            onChange={() => onToggle(r)}
            onClick={(ev) => ev.stopPropagation()}
            aria-label={`Xử lý dòng ${time}`}
          />
        )}
      </td>
      <td className={cn("w-20 py-1.5 font-mono", r.action === "dup" && "line-through")}>{time}</td>
      <td className="w-32 py-1.5">{r.diem || "—"}</td>
      <td className="py-1.5 pr-3">
        {r.action === "keep" && <span className="text-muted-foreground">Giữ nguyên · không cần sửa</span>}
        {r.action === "dup" && <span className="text-muted-foreground">{r.note}</span>}
        {r.action === "shift" &&
          (on ? (
            <span className="flex flex-wrap items-center gap-1.5">
              <Chip className="bg-amber-500/15 text-amber-700 dark:text-amber-400">Dời giờ</Chip>
              <span className="font-mono">
                {time} → <b>{r.newGio}</b>
              </span>
              <span className="text-muted-foreground">({r.note})</span>
            </span>
          ) : (
            <Skipped what={`dời giờ → ${r.newGio} (${r.note})`} />
          ))}
        {r.action === "delete" &&
          (on ? (
            <span className="flex flex-wrap items-center gap-1.5">
              <Chip className="bg-red-500/15 text-red-600 dark:text-red-400">Xóa</Chip>
              <span className="text-muted-foreground">{r.note}</span>
            </span>
          ) : (
            <Skipped what={`xóa (${r.note})`} />
          ))}
      </td>
    </tr>
  );
}

function Skipped({ what }: { what: string }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <Chip className="bg-sky-500/15 text-sky-700 dark:text-sky-400">Để nguyên</Chip>
      <span className="text-muted-foreground line-through">{what}</span>
    </span>
  );
}

function Chip({ className, children }: { className?: string; children: React.ReactNode }) {
  return <span className={cn("rounded px-1.5 py-0.5 font-semibold whitespace-nowrap", className)}>{children}</span>;
}
