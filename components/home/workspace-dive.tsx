"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Anton, Dancing_Script } from "next/font/google";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { LauncherScreen, ToolScreen } from "./workspace-screens";
import s from "./workspace-dive.module.css";

/*
 * Hero trang chủ kiểu "lặn vào laptop":
 *  - Đầu trang: chữ MINH TUẤN cỡ lớn phía sau, laptop đứng trước, thẻ nhân viên
 *    đeo dây lắc lư bên phải.
 *  - Cuộn xuống: phần này được ghim (sticky), laptop phóng to và xoay thẳng đến
 *    khi màn hình gần đầy khung, rồi mỗi nhịp cuộn đổi sang một công cụ, kèm vé
 *    giấy đục lỗ + mô tả + nút trước/sau.
 *  - Cuộn hết đoạn ghim thì trang đi tiếp bình thường (không khóa cuộn).
 *
 * Laptop nằm trong một khung 1440 x 810 đơn vị, đặt bằng một transform duy nhất
 * tính trong JS (pose hero ↔ pose case, nội suy theo tiến độ cuộn).
 */

const anton = Anton({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: "400",
  variable: "--font-anton",
  display: "swap",
});
const handwriting = Dancing_Script({
  subsets: ["latin", "latin-ext", "vietnamese"],
  variable: "--font-script",
  display: "swap",
});

export interface DiveTool {
  id: string;
  title: string;
  category: string;
  tag: string;
  href: string;
}

// Tên ngắn trên vé (Anton, một dòng) và mô tả gọn cho từng công cụ
const SHOWCASE: Record<string, { ticket: string; blurb: string }> = {
  dms: { ticket: "CHUYỂN TUYẾN", blurb: "đổi tuyến từ NPP cũ sang mẫu import chuẩn, mã tuyến mới tự sinh theo ngày và NVBH." },
  faceid: { ticket: "FACEID LOG", blurb: "lọc lượt quét trùng, loại ID chạy thử và tự tách sheet theo ca trực." },
  procurement: { ticket: "NGÂN SÁCH", blurb: "quỹ mua sắm phân bổ 12 tháng, gom các đợt đề xuất và theo dõi giải ngân." },
  finance: { ticket: "SỔ THU CHI", blurb: "nhiều ví một chỗ, ghi thu chi nhanh và đối soát số dư thực tế." },
  passwords: { ticket: "KHO MẬT KHẨU", blurb: "mã hóa AES-GCM ngay trên trình duyệt, máy chủ chỉ giữ bản mã." },
  todos: { ticket: "KANBAN", blurb: "kéo thả việc theo cột, gắn mức ưu tiên và hạn chót cho từng việc." },
  drive: { ticket: "KHO FILE", blurb: "tài liệu theo cây thư mục, băm SHA-256 để không lưu trùng một file hai lần." },
};

// Nhịp cuộn (tính theo chiều cao khung nhìn H)
const HOLD = 0.15; // đứng yên ở hero trước khi bắt đầu lặn
const DIVE = 0.85; // quãng cuộn cho cú lặn
const STEP = 0.5; // quãng cuộn cho mỗi công cụ

// Hộp bao laptop trong khung: x 196 → 1244 (tâm 720), y 80 → 760
const LAP_W = 1048;
const LAP_H = 680;
const LAP_TOP = 80;
const LAP_BOTTOM = 760;

type Phase = "hero" | "dive" | "case";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function WorkspaceDive({ tools }: { tools: DiveTool[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const wmRef = useRef<HTMLDivElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);
  const swingRef = useRef<HTMLDivElement>(null);

  const [idx, setIdx] = useState(-1); // -1 = màn hình chờ
  const [phase, setPhase] = useState<Phase>("hero");
  const phaseRef = useRef<Phase>("hero");

  const count = tools.length;
  const shown = Math.max(0, idx);
  const tool = tools[shown];
  const info = SHOWCASE[tool.id] ?? { ticket: tool.title.toUpperCase(), blurb: tool.title };

  useEffect(() => {
    const section = sectionRef.current!;
    const sticky = stickyRef.current!;
    const frame = frameRef.current!;
    const tilt = tiltRef.current!;
    const wm = wmRef.current!;
    const infoBox = infoRef.current!;
    const header = document.querySelector("header");
    let raf = 0;
    let lastIdx = -2;

    const update = () => {
      raf = 0;
      const W = sticky.clientWidth;
      const H = sticky.clientHeight;
      const mob = W <= 820;
      const r = section.getBoundingClientRect();
      const vt = Math.max(0, r.top); // phần khung còn bị đẩy xuống khi chưa ghim
      const scrolled = Math.max(0, -r.top);
      const hdr = (header?.offsetHeight ?? 64) + 16;
      const n = mob ? W / 430 : Math.min(W / 1440, H / 900);

      // Kéo section lên dưới thanh nav nổi để hero lấp đầy màn hình đầu tiên
      section.style.marginTop = `-${header?.offsetHeight ?? 0}px`;
      sticky.style.setProperty("--n", `${n}px`);
      sticky.style.setProperty("--bs", `${mob ? n * 0.4 : n * 0.95}`);
      sticky.style.setProperty("--hdr", `${hdr}px`);
      sticky.style.setProperty("--vt", `${vt}px`);

      const d = clamp((scrolled - HOLD * H) / (DIVE * H));
      sticky.style.setProperty("--d", d.toFixed(4));
      const e = easeInOut(d);
      const visH = H - vt;

      // Pose hero: laptop đè lên nửa dưới hàng chữ lớn (như người đứng trước chữ)
      let hs: number, hy: number;
      if (!mob) {
        const lapTop = wm.offsetTop + wm.offsetHeight * 0.6;
        hs = Math.min((W * 0.5) / LAP_W, (visH * 0.95 - lapTop) / LAP_H);
        hy = lapTop - LAP_TOP * hs;
      } else {
        hs = Math.min((W - 24) / LAP_W, (H * 0.34) / LAP_H);
        hy = visH * 0.955 - LAP_BOTTOM * hs;
      }

      // Pose case: laptop to nhất có thể, chừa chỗ cho nav, mô tả và nút
      let cs: number, cy: number;
      if (!mob) {
        const top = hdr + 12;
        const avail = H - top - 24;
        cs = Math.min(avail / LAP_H, (W - 400 * n) / LAP_W);
        cy = top + (avail - LAP_H * cs) / 2 - LAP_TOP * cs;
      } else {
        const navH = 76;
        const uiBottom = infoBox.offsetTop + infoBox.offsetHeight + 14;
        cs = Math.min((W - 20) / LAP_W, Math.max(0.15, (H - navH - uiBottom) / LAP_H));
        cy = H - navH - LAP_BOTTOM * cs;
      }

      const sc = lerp(hs, cs, e);
      const x = W / 2 - 720 * sc;
      const y = lerp(hy, cy, e);
      frame.style.transform = `translate(${x}px, ${y}px) scale(${sc})`;
      tilt.style.rotate = `${-3 * (1 - e)}deg`;

      const ph: Phase = d <= 0 ? "hero" : d >= 0.97 ? "case" : "dive";
      if (ph !== phaseRef.current) {
        phaseRef.current = ph;
        setPhase(ph);
      }
      const i = d < 0.9 ? -1 : clamp(Math.floor((scrolled - (HOLD + DIVE) * H) / (STEP * H)), 0, count - 1);
      if (i !== lastIdx) {
        lastIdx = i;
        setIdx(i);
      }
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    // Font tải xong làm hàng chữ đổi cao → tính lại vị trí laptop
    document.fonts?.ready.then(schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [count]);

  const goTo = (i: number) => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    if (!section || !sticky) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = smooth ? "smooth" : "auto";
    if (i >= count) {
      document.getElementById("about")?.scrollIntoView({ behavior });
      return;
    }
    if (i < 0) {
      window.scrollTo({ top: 0, behavior });
      return;
    }
    const H = sticky.clientHeight;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (HOLD + DIVE) * H + (i + 0.3) * STEP * H, behavior });
  };

  const swing = () => {
    const el = swingRef.current;
    if (!el || phaseRef.current !== "hero") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate(
      [
        { transform: "rotate(0deg)" },
        { transform: "rotate(-6deg)" },
        { transform: "rotate(4deg)" },
        { transform: "rotate(-2deg)" },
        { transform: "rotate(0deg)" },
      ],
      { duration: 1400, easing: "ease-out" }
    );
  };

  return (
    <section
      id="hero"
      ref={sectionRef}
      className={cn(s.section, anton.variable, handwriting.variable)}
      style={{ height: `${(1 + HOLD + DIVE + count * STEP) * 100}svh` }}
      aria-label="Giới thiệu và bộ công cụ"
    >
      <div ref={stickyRef} className={s.sticky} data-phase={phase}>
        {/* Hàng chữ lớn phía sau laptop */}
        <div ref={wmRef} className={cn(s.out, s.wmOut)} aria-hidden>
          <svg className={s.wm} viewBox="0 0 1440 300">
            <defs>
              <linearGradient id="wd-wm" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="0.55" stopColor="#dbe5ff" stopOpacity="0.9" />
                <stop offset="1" stopColor="#6b8cff" stopOpacity="0.16" />
              </linearGradient>
            </defs>
            <text x="12" y="262" textLength="1416" lengthAdjust="spacingAndGlyphs" fill="url(#wd-wm)">
              MINH TUẤN
            </text>
          </svg>
        </div>

        <div className={cn(s.out, s.scriptOut)} aria-hidden>
          <div className={s.script}>tự động hóa dữ liệu</div>
        </div>

        {/* Lời giới thiệu ngắn + nút */}
        <div className={cn(s.out, s.introOut)}>
          <span className={cn(s.introItem, s.pill)} style={{ "--k": 0 } as React.CSSProperties}>
            <span className={s.dot} /> Kỹ sư Dữ liệu & Giải pháp DMS · Hữu Nghị Food
          </span>
          <h1 className={cn(s.introItem, s.h1)} style={{ "--k": 1 } as React.CSSProperties}>
            Tự động hóa quy trình & số hóa dữ liệu
          </h1>
          <p className={cn(s.introItem, s.lede)} style={{ "--k": 2 } as React.CSSProperties}>
            Chào bạn, tôi là <b>Nguyễn Minh Tuấn</b>. Đây là không gian làm việc số với các tiện ích tôi tự
            viết cho DMS, chấm công, ngân sách và tài chính.
          </p>
          <div className={cn(s.introItem, s.ctas)} style={{ "--k": 3 } as React.CSSProperties}>
            <button type="button" className={s.ctaMain} onClick={() => goTo(0)}>
              Khám phá {count} công cụ
            </button>
            <Link href="/login" className={s.ctaGhost}>
              Đăng nhập Workspace
            </Link>
          </div>
        </div>

        {/* Thẻ nhân viên đeo dây */}
        <div className={cn(s.out, s.lyOut)} aria-hidden>
          <div className={s.lyDrop}>
            <div className={s.lySway}>
              <div ref={swingRef} className={s.lySwing}>
                <div className={s.strap}>
                  <span>TUANDEPTRAI.IO.VN · TUANDEPTRAI.IO.VN · TUANDEPTRAI.IO.VN · TUANDEPTRAI.IO.VN</span>
                </div>
                <svg className={s.clip} viewBox="0 0 44 72">
                  <defs>
                    <linearGradient id="wd-metal" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#f4f6fa" />
                      <stop offset="0.5" stopColor="#9aa1b2" />
                      <stop offset="1" stopColor="#e3e6ec" />
                    </linearGradient>
                  </defs>
                  <rect x="9" y="0" width="26" height="14" rx="3" fill="url(#wd-metal)" />
                  <circle cx="22" cy="22" r="7" fill="none" stroke="url(#wd-metal)" strokeWidth="4" />
                  <path
                    d="M22 29 v8 c-9 0 -13 6 -13 13 c0 9 7 15 13 15 c7 0 12 -5 12 -11 v-6 h-6 v6 c0 3 -3 5 -6 5 c-4 0 -7 -3 -7 -8 c0 -4 3 -7 7 -7 h2 v-15 z"
                    fill="url(#wd-metal)"
                  />
                </svg>
                <div className={s.sleeve} onPointerEnter={swing}>
                  <div className={s.card}>
                    <div className={s.cardHead}>
                      <b>
                        THẺ
                        <br />
                        NHÂN VIÊN
                      </b>
                      <span>2026</span>
                    </div>
                    <div className={s.cardRole}>DATA & DMS // CNTT</div>
                    <div className={s.cardPhoto}>
                      <img src="/brand/logo-mark.svg?v=2" alt="" draggable={false} />
                    </div>
                    <div className={s.cardRow}><span>HỌ TÊN</span><b>NGUYỄN MINH TUẤN</b></div>
                    <div className={s.cardRow}><span>ĐƠN VỊ</span><b>HỮU NGHỊ FOOD</b></div>
                    <div className={s.cardRow}><span>BỘ PHẬN</span><b>DMS & CNTT</b></div>
                    <div className={s.cardRow}><span>WEB</span><b>TUANDEPTRAI.IO.VN</b></div>
                    <div className={s.barcode} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Laptop */}
        <div ref={frameRef} className={s.frame}>
          <div ref={tiltRef} className={s.tilt}>
            <div className={s.rise}>
              <div className={s.bob}>
                <div className={s.shadow} />
                <div className={s.lid}>
                  <span className={s.cam} />
                  <div
                    className={s.screen}
                    onClick={() => phaseRef.current === "case" && goTo(idx + 1 >= count ? 0 : idx + 1)}
                  >
                    <div className={cn(s.scr, idx < 0 && s.scrOn)} data-on={idx < 0 ? "1" : "0"}>
                      <LauncherScreen />
                    </div>
                    {tools.map((t, i) => (
                      <div key={t.id} className={cn(s.scr, idx === i && s.scrOn)} data-on={idx === i ? "1" : "0"}>
                        <ToolScreen id={t.id} />
                      </div>
                    ))}
                    {idx >= 0 && <div key={idx} className={s.flash} />}
                  </div>
                </div>
                <div className={s.hinge} />
                <div className={s.base} />
              </div>
            </div>
          </div>
        </div>

        <div className={cn(s.out, s.hintOut)} aria-hidden>
          <div className={s.hint}>
            <i className={s.line} />
            <span>cuộn để vào workspace</span>
          </div>
        </div>

        {/* Giao diện khi đã vào trong laptop */}
        <div className={s.caseUi} aria-hidden={phase !== "case"}>
          <div ref={infoRef} className={s.info}>
            <div key={`t${shown}`} className={s.ticket}>
              <i className={s.hole} /><i className={s.hole} /><i className={s.hole} /><i className={s.hole} />
              <h2 className={s.ticketTitle}>{info.ticket}</h2>
              <div className={s.ticketRows}>
                <div>{tool.category.toUpperCase()}</div>
                <div>{tool.tag.toUpperCase()}</div>
                <div>TUANDEPTRAI.IO.VN</div>
              </div>
            </div>
            <div key={`d${shown}`} className={s.desc}>
              <div className={s.descKey} style={{ "--k": 0 } as React.CSSProperties}>
                {`// ${tool.title.toLowerCase()}`}
              </div>
              <p style={{ "--k": 1 } as React.CSSProperties}>— {info.blurb}</p>
              <div className={s.descFoot} style={{ "--k": 2 } as React.CSSProperties}>
                <span className={s.num}>
                  {String(shown + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                </span>
                <Link href={tool.href} className={s.open} tabIndex={phase === "case" ? 0 : -1}>
                  Mở công cụ <ArrowUpRight />
                </Link>
              </div>
            </div>
          </div>

          <button
            type="button"
            className={cn(s.navCase, s.prev)}
            onClick={() => goTo(shown - 1)}
            tabIndex={phase === "case" ? 0 : -1}
          >
            <span className={s.circle}>
              <svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
            </span>
            <span className={s.navLabel}>
              {shown === 0 ? "về " : "công cụ "}
              <br />
              {shown === 0 ? "đầu trang" : "trước"}
            </span>
          </button>
          <button
            type="button"
            className={cn(s.navCase, s.next)}
            onClick={() => goTo(shown + 1)}
            tabIndex={phase === "case" ? 0 : -1}
          >
            <span className={s.circle}>
              <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </span>
            <span className={s.navLabel}>
              {shown === count - 1 ? "xem " : "công cụ "}
              <br />
              {shown === count - 1 ? "tiếp" : "tiếp theo"}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
