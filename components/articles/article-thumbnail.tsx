"use client";

import { useState } from "react";
import { BookOpen, FileSpreadsheet, PlayCircle, Sparkles, Video } from "lucide-react";
import { cn } from "@/lib/utils";

interface ArticleThumbnailProps {
  coverImage?: string | null;
  title: string;
  categoryName?: string | null;
  aspectRatio?: "video" | "square" | "compact";
  className?: string;
  priority?: boolean;
}

export function ArticleThumbnail({
  coverImage,
  title,
  categoryName,
  aspectRatio = "video",
  className,
}: ArticleThumbnailProps) {
  const [imgError, setImgError] = useState(false);

  // Nhận diện nếu bài viết có video minh họa
  const isVideoGuide =
    title.toLowerCase().includes("video") ||
    title.toLowerCase().includes("hd") ||
    title.toLowerCase().includes("hướng dẫn");

  // Đường dẫn ảnh
  const imageSrc = coverImage
    ? coverImage.startsWith("/") || coverImage.startsWith("http")
      ? coverImage
      : `/api/anh-bai-viet/${coverImage}`
    : null;

  const aspectClass =
    aspectRatio === "video"
      ? "aspect-video"
      : aspectRatio === "square"
      ? "aspect-square"
      : "aspect-[4/3]";

  if (imageSrc && !imgError) {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-lg border border-border bg-muted shadow-sm transition-all group-hover:shadow-glow",
          aspectClass,
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={title}
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={() => setImgError(true)}
          loading="lazy"
        />

        {/* Huy hiệu Video nhỏ góc trên nếu là video */}
        {isVideoGuide && (
          <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded-lg border border-border bg-black/70 px-1.5 py-0.5 text-xs font-bold text-white shadow-sm backdrop-blur-xs">
            <PlayCircle className="size-3 text-red-500 fill-white" />
            <span>VIDEO</span>
          </div>
        )}

        {categoryName && (
          <div className="absolute top-2 left-2 rounded-lg border border-border bg-white/95 px-1.5 py-0.5 text-xs font-bold uppercase tracking-wider text-primary shadow-sm backdrop-blur-xs dark:bg-card">
            {categoryName}
          </div>
        )}
      </div>
    );
  }

  // Fallback Neo-Brutalism Thumbnail sang trọng & ấn tượng
  const isDMS = (categoryName || "").toLowerCase().includes("dms") || title.toLowerCase().includes("dms");

  return (
    <div
      className={cn(
        "relative flex flex-col justify-between overflow-hidden rounded-lg border border-border p-3 shadow-sm transition-all group-hover:shadow-glow",
        isDMS
          ? "bg-gradient-to-br from-muted via-muted to-muted dark:from-card"
          : "bg-gradient-to-br from-muted to-muted dark:from-card",
        aspectClass,
        className
      )}
    >
      {/* Họa tiết lưới mờ trang trí */}
      <div
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            "radial-gradient(#1C1917 1px, transparent 1px), 1px)",
          backgroundSize: "16px 16px",
          backgroundPosition: "0 0, 8px 8px",
        }}
      />

      {/* Dải sọc trang trí góc trên */}
      <div className="absolute -right-8 -top-8 size-20 rotate-12 rounded-lg border border-border bg-primary/20" />

      {/* Top Header của Thumbnail */}
      <div className="relative z-10 flex items-center justify-between">
        <span className="rounded-lg border border-border bg-card px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-primary shadow-sm">
          {categoryName || "HNF DOCS"}
        </span>

        {isVideoGuide ? (
          <div className="icon-tile size-7 tile-red">
            <Video className="size-3.5" />
          </div>
        ) : isDMS ? (
          <div className="icon-tile size-7 tile-emerald">
            <FileSpreadsheet className="size-3.5" />
          </div>
        ) : (
          <div className="icon-tile size-7 tile-amber">
            <BookOpen className="size-3.5" />
          </div>
        )}
      </div>

      {/* Center Icon hoặc Chữ ký hiệu */}
      <div className="relative z-10 my-auto text-center">
        <div className="font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground/90 line-clamp-2 leading-none">
          {title.slice(0, 36)}
        </div>
      </div>

      {/* Bottom Footer của Thumbnail */}
      <div className="relative z-10 flex items-center justify-between text-xs font-bold uppercase tracking-widest text-muted-foreground border-t border-border pt-1.5">
        <span className="flex items-center gap-1">
          <Sparkles className="size-2.5 text-primary" /> HNF DATA &bull; DMS
        </span>
        <span className="text-primary font-bold">XEM NGAY &rarr;</span>
      </div>
    </div>
  );
}
