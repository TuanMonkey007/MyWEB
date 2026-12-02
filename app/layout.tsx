import type { Metadata } from "next";
import localFont from "next/font/local";
import { Space_Grotesk } from "next/font/google";
import Script from "next/script";
import { STRIP_EXTENSION_ATTRS_SCRIPT } from "@/lib/strip-extension-attrs";
import { themeStyleVars } from "@/lib/theme-color";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { getSettings } from "@/lib/settings";
import "./globals.css";

// Font tự host trong repo (assets/fonts) — build không phụ thuộc mạng
// tới Google Fonts (từng làm fail build khi mạng chập chờn)
const inter = localFont({
  src: "../assets/fonts/Inter-Variable.ttf",
  variable: "--font-inter",
  weight: "100 900",
});

const beVietnam = localFont({
  src: [
    { path: "../assets/fonts/BeVietnamPro-Regular.ttf", weight: "400" },
    { path: "../assets/fonts/BeVietnamPro-Medium.ttf", weight: "500" },
    { path: "../assets/fonts/BeVietnamPro-SemiBold.ttf", weight: "600" },
    { path: "../assets/fonts/BeVietnamPro-Bold.ttf", weight: "700" },
  ],
  variable: "--font-be-vietnam",
});

const roboto = localFont({
  src: "../assets/fonts/Roboto-Variable.ttf",
  variable: "--font-roboto",
  weight: "100 900",
});

// Font tiêu đề (tiện ích font-display, h1–h3) — Space Grotesk như bản demo
// fintech; có bộ ký tự tiếng Việt. next/font tải lúc build rồi tự host, nên
// runtime không có request nào ra Google Fonts.
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});


export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings().catch(() => null);
  const platformName = settings?.platformName || "Minh Tuấn";
  const customIcon = settings?.faviconPath
    ? `/api/branding/favicon?v=${encodeURIComponent(settings.faviconPath)}`
    : null;

  const siteTitle = `${platformName} · Không gian làm việc số & Kết nối`;
  const siteDesc =
    "Không gian làm việc số, chia sẻ kiến thức & giải pháp tự động hóa quy trình. Kết nối và liên hệ ngay với Tuấn nhé!";
  const siteUrl = "https://tuandeptrai.io.vn";

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: siteTitle,
      template: `%s · ${platformName}`,
    },
    description: siteDesc,
    keywords: [
      "Minh Tuấn",
      "Tuannm",
      "tuandeptrai",
      "tuandeptrai.io.vn",
      "Hữu Nghị Food",
      "DMS",
      "Không gian làm việc số",
      "Tự động hóa quy trình",
    ],
    authors: [{ name: "Nguyễn Minh Tuấn", url: siteUrl }],
    creator: "Nguyễn Minh Tuấn",
    // Favicon tải lên trong Cài đặt được ưu tiên; chưa có thì dùng bộ logo TD trong public/brand
    icons: customIcon
      ? { icon: customIcon, shortcut: customIcon, apple: customIcon }
      : {
          icon: [
            { url: "/brand/logo-mark.svg?v=2", type: "image/svg+xml" },
            { url: "/brand/logo-mark-32.png?v=2", sizes: "32x32", type: "image/png" },
            { url: "/brand/logo-mark-16.png?v=2", sizes: "16x16", type: "image/png" },
          ],
          shortcut: "/brand/logo-mark-32.png?v=2",
          apple: { url: "/brand/logo-mark-180.png?v=2", sizes: "180x180" },
        },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      url: siteUrl,
      title: siteTitle,
      description: siteDesc,
      siteName: platformName,
      images: [
        {
          url: "/og-image.jpg",
          width: 1200,
          height: 630,
          alt: siteTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: siteTitle,
      description: siteDesc,
      images: ["/og-image.jpg"],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSettings();
  const fontVar = `var(--font-${settings.fontFamily})`;

  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${inter.variable} ${beVietnam.variable} ${roboto.variable} ${spaceGrotesk.variable} h-full antialiased`}
      style={
        {
          fontSize: `${settings.fontSize}px`,
          // Tên biến phải khớp --app-font trong globals.css. Trước đây đặt nhầm
          // --font-geist-sans (sót từ template) nên font tải về mà không hề được
          // áp, cả app rơi về serif mặc định của trình duyệt.
          "--app-font": fontVar,
          // Màu nhấn admin chọn trong Cài đặt — cấp giá trị cho cả hai chế độ,
          // globals.css tự lấy bộ --tl-* (sáng) hoặc --td-* (tối)
          ...themeStyleVars(settings.themeColor),
        } as React.CSSProperties
      }
    >
      {/* suppressHydrationWarning: lớp bảo hiểm cho chính thẻ body */}
      <body suppressHydrationWarning className="min-h-full flex flex-col">
        {/* Dọn thuộc tính do extension trình duyệt chèn (Bitdefender
            bis_skin_checked, IDM, Grammarly...) TRƯỚC khi React hydrate. HTML
            máy chủ trả về vốn sạch — xem lib/strip-extension-attrs.ts.
            Phải nằm TRONG <body>: đặt thẻ script làm con trực tiếp của <html>
            là HTML không hợp lệ và tự nó gây hydration error. */}
        <Script
          id="strip-extension-attrs"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: STRIP_EXTENSION_ATTRS_SCRIPT }}
        />
        <ThemeProvider>
          {children}
          <Toaster richColors position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
