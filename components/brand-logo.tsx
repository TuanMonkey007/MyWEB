import { cn } from "@/lib/utils";

/**
 * Logo TuanDepTrai.io.vn — bộ file SVG trong public/brand/.
 *  - Bản động (logo-animated*.svg): chữ thở nhẹ, huy hiệu phát sáng, sao lấp lánh.
 *  - Máy bật "giảm chuyển động" thì <picture> đổi sang bản tĩnh logo-horizontal-*.svg.
 *  - Nền sáng/tối theo lớp .dark của next-themes: render cả hai, ẩn bằng dark:.
 */

// Tỉ lệ khung SVG gốc (viewBox 556 x 100)
const W = 556;
const H = 100;

type Size = "sm" | "md" | "lg";

const HEIGHT: Record<Size, string> = {
  sm: "h-7",
  md: "h-8 sm:h-10",
  lg: "h-12 sm:h-16",
};

function Wordmark({ theme, size, className }: { theme: "dark" | "light"; size: string; className?: string }) {
  const animated = theme === "dark" ? "/brand/logo-animated.svg" : "/brand/logo-animated-light.svg";
  return (
    <picture className={cn("shrink-0", className)}>
      <source media="(prefers-reduced-motion: reduce)" srcSet={`/brand/logo-horizontal-${theme}.svg`} />
      <img src={animated} alt="" width={W} height={H} draggable={false} className={cn("block w-auto", size)} />
    </picture>
  );
}

/** Chỉ huy hiệu TD (tĩnh) — dùng ở chỗ hẹp */
export function BrandMark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/logo-mark.svg"
      alt=""
      width={128}
      height={128}
      draggable={false}
      className={cn("block size-9 shrink-0", className)}
    />
  );
}

export function BrandLogo({
  size = "md",
  tagline,
  taglineBelow = false,
  onDark = false,
  markOnMobile = false,
  className,
}: {
  size?: Size;
  /** Dòng phụ: mặc định nằm bên phải (chỉ hiện ở màn rộng) */
  tagline?: string;
  /** Đặt dòng phụ dưới logo, hiện ở mọi cỡ màn hình */
  taglineBelow?: boolean;
  /** Nền luôn tối (footer) — luôn dùng bản chữ trắng */
  onDark?: boolean;
  /** Điện thoại chỉ hiện huy hiệu để nhường chỗ cho nút */
  markOnMobile?: boolean;
  className?: string;
}) {
  const h = HEIGHT[size];

  return (
    <span
      className={cn(
        "inline-flex min-w-0",
        taglineBelow ? "flex-col items-center gap-1.5 md:items-start" : "items-center gap-3",
        className
      )}
    >
      <span className="sr-only">TuanDepTrai.io.vn</span>
      {markOnMobile && <BrandMark className="sm:hidden" />}
      <span aria-hidden className={cn("contents", markOnMobile && "max-sm:hidden")}>
        {onDark ? (
          <Wordmark theme="dark" size={h} />
        ) : (
          <>
            <Wordmark theme="light" size={h} className="block dark:hidden" />
            <Wordmark theme="dark" size={h} className="hidden dark:block" />
          </>
        )}
      </span>
      {tagline && (
        <span
          className={cn(
            "text-xs font-medium leading-snug",
            onDark ? "text-slate-400" : "text-muted-foreground",
            taglineBelow ? "block" : "hidden max-w-44 border-l border-border pl-3 xl:block"
          )}
        >
          {tagline}
        </span>
      )}
    </span>
  );
}
