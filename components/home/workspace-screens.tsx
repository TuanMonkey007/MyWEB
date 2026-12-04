import {
  ArrowRight,
  Copy,
  FileSpreadsheet,
  Folder,
  FolderOpen,
  HardDrive,
  Layers,
  Lock,
  PiggyBank,
  ScanFace,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import m from "./workspace-screens.module.css";

/**
 * Màn hình mô phỏng bên trong laptop ở hero trang chủ. Toàn bộ là HTML vẽ
 * theo đơn vị khung 896 x 600 (khung laptop được scale bằng transform), số
 * liệu là dữ liệu minh họa — không đọc dữ liệu thật của Workspace.
 */

export const SCREEN_APPS = [
  { id: "dms", name: "Chuyển tuyến", tone: "tile-cyan", icon: FileSpreadsheet },
  { id: "faceid", name: "FaceID", tone: "tile-pink", icon: ScanFace },
  { id: "procurement", name: "Ngân sách", tone: "tile-orange", icon: PiggyBank },
  { id: "finance", name: "Thu chi", tone: "tile-emerald", icon: Wallet },
  { id: "passwords", name: "Mật khẩu", tone: "tile-amber", icon: ShieldCheck },
  { id: "todos", name: "Kanban", tone: "tile-violet", icon: Layers },
  { id: "drive", name: "Kho file", tone: "tile-blue", icon: HardDrive },
] as const;

type AppId = (typeof SCREEN_APPS)[number]["id"];

function Chrome({ id, path, title, sub, tag, children }: {
  id: AppId;
  path: string;
  title: string;
  sub: string;
  tag: string;
  children: React.ReactNode;
}) {
  const app = SCREEN_APPS.find((a) => a.id === id)!;
  const Icon = app.icon;
  return (
    <div className={m.app}>
      <div className={m.bar}>
        <i /><i /><i />
        <span className={m.url}>
          <Lock className={m.urlLock} />
          tuandeptrai.io.vn/{path}
        </span>
      </div>
      <div className={m.body}>
        <aside className={m.side}>
          <img src="/brand/logo-mark.svg?v=2" alt="" className={m.sideLogo} draggable={false} />
          {SCREEN_APPS.map((a) => {
            const I = a.icon;
            return (
              <span key={a.id} className={cn("icon-tile", a.tone, m.sideTile, a.id === id && m.sideOn)}>
                <I />
              </span>
            );
          })}
        </aside>
        <main className={m.main}>
          <div className={m.head}>
            <span className={cn("icon-tile", app.tone, m.headTile)}>
              <Icon />
            </span>
            <div className={m.headText}>
              <b>{title}</b>
              <small>{sub}</small>
            </div>
            <span className={m.chip}>{tag}</span>
          </div>
          <div className={m.content}>{children}</div>
        </main>
      </div>
    </div>
  );
}

/** Màn hình chờ trước khi "lặn" vào: bàn làm việc với 7 ứng dụng */
export function LauncherScreen() {
  return (
    <div className={m.launcher}>
      <div className={m.launchTop}>
        <span>Workspace · Minh Tuấn</span>
        <span>08:30 · Thứ Hai</span>
      </div>
      <div className={m.launchHero}>
        <img src="/brand/logo-mark.svg?v=2" alt="" className={m.launchLogo} draggable={false} />
        <b>Chào buổi sáng, Tuấn</b>
        <small>7 công cụ sẵn sàng · dữ liệu đã đồng bộ</small>
      </div>
      <div className={m.launchGrid}>
        {SCREEN_APPS.map((a, i) => {
          const I = a.icon;
          return (
            <div key={a.id} className={m.launchApp} style={{ "--i": i } as React.CSSProperties}>
              <span className={cn("icon-tile", a.tone, m.launchTile)}>
                <I />
              </span>
              <span>{a.name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const DMS_ROWS = [
  ["T0512-NV028", "NV028 · Lan", "Tạp hóa Bình An", "05/12"],
  ["T0512-NV028", "NV028 · Lan", "Siêu thị Mai Hương", "05/12"],
  ["T0512-NV031", "NV031 · Hùng", "Đại lý Thành Công", "05/12"],
  ["T0512-NV031", "NV031 · Hùng", "Cửa hàng Hoa Mai", "05/12"],
  ["T0512-NV044", "NV044 · Trang", "Tạp hóa Ngọc Ánh", "05/12"],
  ["T0512-NV044", "NV044 · Trang", "Minimart 24h", "05/12"],
];

function DmsScreen() {
  return (
    <Chrome id="dms" path="dms" title="Chuyển tuyến giữa các NPP" sub="Sinh mã tuyến mới theo ngày + mã NVBH" tag="DMS cốt lõi">
      <div className={m.flow}>
        <span className={m.pill}>NPP cũ · Minh Phát</span>
        <ArrowRight className={m.flowArrow} />
        <span className={cn(m.pill, m.pillOn)}>NPP mới · An Khang</span>
        <span className={m.flowNote}>1.248 khách hàng · 36 tuyến</span>
      </div>
      <div className={m.table}>
        <div className={cn(m.tr, m.th)}>
          <span>Mã tuyến mới</span><span>NVBH</span><span>Khách hàng</span><span>Hiệu lực</span>
        </div>
        {DMS_ROWS.map((r, i) => (
          <div key={i} className={cn(m.tr, m.rise)} style={{ "--i": i } as React.CSSProperties}>
            <span className={m.mono} style={{ color: "#5EEAD4" }}>{r[0]}</span>
            <span>{r[1]}</span>
            <span>{r[2]}</span>
            <span className={m.mono}>{r[3]}</span>
          </div>
        ))}
      </div>
      <div className={m.footer}>
        <span className={m.ok}>✓ Đã chuẩn hóa ngày tháng & mã đơn vị</span>
        <span className={m.btn} style={{ background: "#0E8FA8" }}>Xuất file import</span>
      </div>
    </Chrome>
  );
}

const FACE_ROWS: [string, string, string, "ok" | "dup" | "test"][] = [
  ["07:58:12", "HN-0231", "Nguyễn Văn An", "ok"],
  ["07:59:40", "HN-0231", "Nguyễn Văn An", "dup"],
  ["08:01:05", "HN-0187", "Trần Thị Hoa", "ok"],
  ["08:02:33", "TEST-01", "Máy chạy thử", "test"],
  ["08:04:19", "HN-0412", "Lê Minh Đức", "ok"],
  ["08:04:51", "HN-0412", "Lê Minh Đức", "dup"],
];

function FaceIdScreen() {
  return (
    <Chrome id="faceid" path="faceid" title="Lọc dữ liệu chấm công FaceID" sub="Cổng bảo vệ · tháng 11/2026" tag="Tự động hóa">
      <div className={m.stats}>
        <div><b>12.480</b><small>lượt quét</small></div>
        <div><b style={{ color: "#FF8FCB" }}>1.932</b><small>trùng đã lọc</small></div>
        <div><b>3</b><small>ca tách sheet</small></div>
      </div>
      <div className={m.tabs}>
        <span className={m.tabOn}>Ca sáng</span><span>Ca chiều</span><span>Ca đêm</span>
      </div>
      <div className={m.list}>
        {FACE_ROWS.map((r, i) => (
          <div key={i} className={cn(m.li, m.rise, r[3] !== "ok" && m.liOff)} style={{ "--i": i } as React.CSSProperties}>
            <span className={m.mono}>{r[0]}</span>
            <span className={m.mono}>{r[1]}</span>
            <span className={m.liName}>{r[2]}</span>
            <span className={cn(m.tag, r[3] === "ok" ? m.tagOk : r[3] === "dup" ? m.tagWarn : m.tagMute)}>
              {r[3] === "ok" ? "Hợp lệ" : r[3] === "dup" ? "Trùng < 2 phút" : "ID thử · loại"}
            </span>
          </div>
        ))}
      </div>
    </Chrome>
  );
}

const BUDGET = [62, 70, 48, 85, 74, 66, 90, 58, 77, 69, 40, 30];

function ProcurementScreen() {
  return (
    <Chrome id="procurement" path="procurement" title="Quản lý Ngân sách mua sắm" sub="Quỹ IT · phân bổ 12 tháng" tag="Quản trị quỹ">
      <div className={m.stats}>
        <div><b>1,2 tỷ</b><small>tổng quỹ năm</small></div>
        <div><b style={{ color: "#FFB066" }}>68%</b><small>đã giải ngân</small></div>
        <div><b>14</b><small>đợt đề xuất</small></div>
      </div>
      <div className={m.chart}>
        {BUDGET.map((v, i) => (
          <div key={i} className={m.barCol}>
            <span className={m.barTrack}>
              <span className={cn(m.barFill, m.grow)} style={{ height: `${v}%`, "--i": i } as React.CSSProperties} />
            </span>
            <small>T{i + 1}</small>
          </div>
        ))}
      </div>
      <div className={m.progress}>
        <span>Đợt 14 · Máy in & mực</span>
        <span className={m.track}><span className={m.grow} style={{ width: "72%", background: "linear-gradient(90deg,#FFB066,#E8500C)" }} /></span>
        <span className={m.mono}>36,4 / 50 tr</span>
      </div>
    </Chrome>
  );
}

function FinanceScreen() {
  const wallets = [
    ["Tiền mặt", "4.250.000", "#059660"],
    ["Vietcombank", "38.910.000", "#0E8FA8"],
    ["Ví MoMo", "1.120.000", "#D61F7A"],
  ];
  const tx = [
    ["Ăn trưa", "Tiền mặt", "−45.000", false],
    ["Lương tháng 11", "Vietcombank", "+18.500.000", true],
    ["Điện nước", "Vietcombank", "−1.240.000", false],
    ["Cà phê", "Ví MoMo", "−35.000", false],
  ] as const;
  return (
    <Chrome id="finance" path="finance" title="Sổ thu chi & Quản lý ví" sub="Số dư đối soát · hôm nay" tag="Dòng tiền">
      <div className={m.wallets}>
        {wallets.map(([n, v, c], i) => (
          <div key={n} className={cn(m.wallet, m.rise)} style={{ "--i": i, "--c": c } as React.CSSProperties}>
            <small>{n}</small>
            <b>{v} đ</b>
          </div>
        ))}
      </div>
      <div className={m.list}>
        {tx.map(([n, w, v, inc], i) => (
          <div key={n} className={cn(m.li, m.rise)} style={{ "--i": i + 3 } as React.CSSProperties}>
            <span className={m.liName}>{n}</span>
            <span className={m.muted}>{w}</span>
            <span className={m.mono} style={{ color: inc ? "#6EE7A8" : "#F5F7FF", marginLeft: "auto" }}>{v}</span>
          </div>
        ))}
      </div>
    </Chrome>
  );
}

function PasswordsScreen() {
  const items = [
    ["G", "Gmail công việc", "tuannm@…", "#D9262E"],
    ["D", "DMS Hữu Nghị", "admin.dms", "#0E8FA8"],
    ["V", "Vietcombank", "tuannm", "#059660"],
    ["Z", "Zalo OA", "huunghi.food", "#0062E6"],
    ["W", "Wi-Fi văn phòng", "HN-Office-5G", "#6A2EE0"],
  ];
  return (
    <Chrome id="passwords" path="passwords" title="Kho mật khẩu mã hóa đầu-cuối" sub="Giải mã ngay trên trình duyệt" tag="Zero-Knowledge">
      <div className={m.vaultBanner}>
        <ShieldCheck className={m.vaultIcon} />
        <span>Mã hóa AES-GCM 256-bit · máy chủ chỉ giữ bản mã</span>
        <span className={m.mono} style={{ marginLeft: "auto", color: "#FFD35C" }}>tự khóa 04:59</span>
      </div>
      <div className={m.list}>
        {items.map(([l, n, u, c], i) => (
          <div key={n} className={cn(m.li, m.rise)} style={{ "--i": i } as React.CSSProperties}>
            <span className={m.avatar} style={{ background: c }}>{l}</span>
            <span className={m.liName}>{n}</span>
            <span className={m.muted}>{u}</span>
            <span className={m.mono} style={{ marginLeft: "auto", letterSpacing: "3px" }}>••••••••</span>
            <Copy className={m.copy} />
          </div>
        ))}
      </div>
    </Chrome>
  );
}

function TodosScreen() {
  const cols: [string, [string, "Cao" | "Vừa" | "Thấp"][]][] = [
    ["Cần làm", [["Gửi báo cáo 5.2 cho NPP", "Cao"], ["Cập nhật giá kênh MT", "Vừa"]]],
    ["Đang làm", [["Đối soát VAT đợt 14", "Cao"], ["Lọc log FaceID T11", "Vừa"], ["Sao lưu Drive", "Thấp"]]],
    ["Xong", [["Chuyển tuyến NPP An Khang", "Vừa"], ["Cấp tài khoản NVBH mới", "Thấp"]]],
  ];
  const tone = { Cao: m.tagWarn, Vừa: m.tagAmber, Thấp: m.tagMute };
  let k = 0;
  return (
    <Chrome id="todos" path="todos" title="Quản lý công việc & Kanban" sub="Tuần 49 · 7 việc đang mở" tag="Năng suất">
      <div className={m.kanban}>
        {cols.map(([name, cards]) => (
          <div key={name} className={m.kcol}>
            <div className={m.khead}>{name}<span>{cards.length}</span></div>
            {cards.map(([t, p]) => (
              <div key={t} className={cn(m.kcard, m.rise)} style={{ "--i": k++ } as React.CSSProperties}>
                <span>{t}</span>
                <span className={cn(m.tag, tone[p])}>{p}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Chrome>
  );
}

function DriveScreen() {
  const files = [
    ["BaoCao_DoanhSo_T11.xlsx", "2,4 MB", "9f2c…a71e"],
    ["HopDong_NPP_AnKhang.pdf", "860 KB", "41bd…07c3"],
    ["Tuyen_BanHang_2026.xlsx", "1,1 MB", "c08e…5f92"],
    ["LogFaceID_T11.csv", "3,7 MB", "7a13…e4d0"],
  ];
  return (
    <Chrome id="drive" path="drive" title="Kho lưu trữ file chống trùng" sub="Tài liệu nội bộ · 2,3 GB" tag="Lưu trữ số">
      <div className={m.drive}>
        <div className={m.tree}>
          <span><FolderOpen className={m.treeIcon} /> Hữu Nghị Food</span>
          <span className={m.treeSub}><Folder className={m.treeIcon} /> Báo cáo DMS</span>
          <span className={cn(m.treeSub, m.treeOn)}><FolderOpen className={m.treeIcon} /> Năm 2026</span>
          <span className={m.treeSub}><Folder className={m.treeIcon} /> Hợp đồng NPP</span>
          <span className={m.treeSub}><Folder className={m.treeIcon} /> Nhân sự</span>
        </div>
        <div className={m.files}>
          <div className={m.dupNote}>Bỏ qua 3 file trùng nội dung (SHA-256)</div>
          {files.map(([n, s, h], i) => (
            <div key={n} className={cn(m.li, m.rise)} style={{ "--i": i } as React.CSSProperties}>
              <FileSpreadsheet className={m.fileIcon} />
              <span className={m.liName}>{n}</span>
              <span className={m.muted}>{s}</span>
              <span className={m.mono} style={{ marginLeft: "auto", color: "#5BB0FF" }}>{h}</span>
            </div>
          ))}
        </div>
      </div>
    </Chrome>
  );
}

const SCREENS: Record<AppId, () => React.ReactElement> = {
  dms: DmsScreen,
  faceid: FaceIdScreen,
  procurement: ProcurementScreen,
  finance: FinanceScreen,
  passwords: PasswordsScreen,
  todos: TodosScreen,
  drive: DriveScreen,
};

export function ToolScreen({ id }: { id: string }) {
  const S = SCREENS[id as AppId];
  return S ? <S /> : null;
}
