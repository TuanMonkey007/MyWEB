"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  Code2,
  Copy,
  Eye,
  EyeOff,
  FileCode,
  Heading2,
  List,
  Quote,
  Table as TableIcon,
  Video,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function HtmlEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (html: string) => void;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showPreview, setShowPreview] = useState(false);

  // Chèn thẻ HTML tại vị trí con trỏ
  function insertSnippet(before: string, after: string = "", defaultText: string = "") {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const current = ta.value;
    const selectedText = current.substring(start, end) || defaultText;
    const updated = current.substring(0, start) + before + selectedText + after + current.substring(end);
    onChange(updated);

    setTimeout(() => {
      ta.focus();
      const newCursor = start + before.length + selectedText.length;
      ta.setSelectionRange(newCursor, newCursor);
    }, 10);
  }

  // Định dạng lại thụt lề HTML cơ bản
  function formatHtml() {
    try {
      let formatted = "";
      const reg = /(>)(<)(\/*)/g;
      let xml = value.replace(reg, "$1\r\n$2$3");
      let pad = 0;
      xml.split("\r\n").forEach((node) => {
        let indent = 0;
        if (node.match(/.+<\/\w[^>]*>$/)) {
          indent = 0;
        } else if (node.match(/^<\/\w/)) {
          if (pad !== 0) pad -= 1;
        } else if (node.match(/^<\w[^>]*[^\/]>.*$/)) {
          indent = 1;
        } else {
          indent = 0;
        }
        formatted += "  ".repeat(pad) + node + "\r\n";
        pad += indent;
      });
      onChange(formatted.trim());
      toast.success("Đã định dạng lại mã HTML");
    } catch {
      toast.error("Không thể tự động thụt lề HTML");
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(value);
    toast.success("Đã sao chép mã nguồn HTML");
  }

  // Xử lý phím Tab trong textarea
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Tab") {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const updated = ta.value.substring(0, start) + "  " + ta.value.substring(end);
      onChange(updated);
      setTimeout(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
      }, 0);
    }
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
      {/* HTML Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-border bg-muted p-2 dark:bg-card">
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1.5 inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-primary">
            <FileCode className="size-3.5" /> Thẻ nhanh:
          </span>

          <button
            type="button"
            title="Thẻ H2"
            onClick={() => insertSnippet("<h2>", "</h2>", "Tiêu đề mục")}
            className="flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-xs font-bold text-foreground shadow-sm hover:bg-muted"
          >
            <Heading2 className="size-3 text-primary" /> H2
          </button>

          <button
            type="button"
            title="Thẻ H3"
            onClick={() => insertSnippet("<h3>", "</h3>", "Tiêu đề phụ")}
            className="flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-xs font-bold text-foreground shadow-sm hover:bg-muted"
          >
            H3
          </button>

          <button
            type="button"
            title="Đoạn văn"
            onClick={() => insertSnippet("<p>", "</p>", "Nội dung đoạn văn…")}
            className="rounded-lg border border-border bg-card px-2 py-1 text-xs font-bold text-foreground shadow-sm hover:bg-muted"
          >
            &lt;p&gt;
          </button>

          <button
            type="button"
            title="Trích dẫn"
            onClick={() => insertSnippet("<blockquote>\n  <p>", "</p>\n</blockquote>", "Trích dẫn lưu ý quan trọng…")}
            className="flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-xs font-bold text-foreground shadow-sm hover:bg-muted"
          >
            <Quote className="size-3 text-primary" /> Quote
          </button>

          <button
            type="button"
            title="Danh sách"
            onClick={() => insertSnippet("<ul>\n  <li>", "</li>\n  <li>Mục 2</li>\n</ul>", "Mục 1")}
            className="flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-xs font-bold text-foreground shadow-sm hover:bg-muted"
          >
            <List className="size-3 text-primary" /> List
          </button>

          <button
            type="button"
            title="Khối lệnh Code"
            onClick={() => insertSnippet('<pre><code class="language-bash">\n', "\n</code></pre>", "# Lệnh chạy thử nghiệm")}
            className="flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-xs font-bold text-foreground shadow-sm hover:bg-muted"
          >
            <Code2 className="size-3 text-primary" /> Code
          </button>

          <button
            type="button"
            title="Bảng"
            onClick={() =>
              insertSnippet(
                '<table class="w-full border-collapse border border-border my-4">\n  <thead>\n    <tr class="bg-muted">\n      <th class="border border-border p-2">Cột 1</th>\n      <th class="border border-border p-2">Cột 2</th>\n    </tr>\n  </thead>\n  <tbody>\n    <tr>\n      <td class="border border-border p-2">Dữ liệu 1</td>\n      <td class="border border-border p-2">Dữ liệu 2</td>\n    </tr>\n  </tbody>\n</table>\n'
              )
            }
            className="flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-xs font-bold text-foreground shadow-sm hover:bg-muted"
          >
            <TableIcon className="size-3 text-primary" /> Table
          </button>

          <button
            type="button"
            title="Chèn Video (MP4 / Link Drive)"
            onClick={() =>
              insertSnippet(
                '<div class="my-4 overflow-hidden rounded-lg border border-border bg-black shadow-card">\n  <video controls playsinline webkit-playsinline preload="metadata" class="w-full h-auto block">\n    <source src="',
                '" type="video/mp4">\n    Trình duyệt không hỗ trợ phát video này.\n  </video>\n</div>',
                "URL_VIDEO_HOAC_LINK_DRIVE"
              )
            }
            className="flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-xs font-bold text-primary shadow-sm hover:bg-accent"
          >
            <Video className="size-3 text-primary" /> Video MP4
          </button>

          <button
            type="button"
            title="Hộp thông báo Callout"
            onClick={() =>
              insertSnippet(
                '<div class="my-4 rounded-lg border border-border bg-accent p-4 shadow-sm">\n  <strong class="text-primary font-bold">Lưu ý:</strong>\n  <p class="mt-1 text-sm text-foreground">',
                "</p>\n</div>",
                "Nội dung cần đặc biệt chú ý…"
              )
            }
            className="rounded-lg border border-border bg-accent px-2 py-1 text-xs font-bold text-primary shadow-sm hover:bg-accent"
          >
            Callout Box
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={formatHtml}
            title="Tự động thụt lề mã HTML"
            className="flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground shadow-sm hover:bg-muted"
          >
            <Wand2 className="size-3.5 text-primary" /> Thụt lề
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title="Sao chép toàn bộ HTML"
            className="flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground shadow-sm hover:bg-muted"
          >
            <Copy className="size-3.5" /> Copy
          </button>

          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className={cn(
              "flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-bold transition-all shadow-sm",
              showPreview
                ? "bg-primary text-primary-foreground"
                : "bg-card text-foreground hover:bg-muted"
            )}
          >
            {showPreview ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            {showPreview ? "Tắt xem trước" : "Xem trước"}
          </button>
        </div>
      </div>

      {/* Editor & Preview Split */}
      <div className={cn("grid", showPreview ? "grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-border" : "grid-cols-1")}>
        {/* Source Textarea */}
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            placeholder="Viết hoặc dán mã HTML ở đây (ví dụ: <h2>Tiêu đề</h2><p>Nội dung...</p>)..."
            className="min-h-[460px] w-full resize-y bg-[#070B20] p-4 font-mono text-xs sm:text-sm text-slate-100 outline-none focus:ring-2 focus:ring-primary leading-relaxed selection:bg-primary selection:text-white"
          />
          <div className="absolute bottom-2 right-3 rounded bg-black/60 px-2 py-0.5 text-xs font-mono text-muted-foreground">
            {value.length} ký tự · Hỗ trợ Tab & Phím tắt HTML
          </div>
        </div>

        {/* Live Preview Pane */}
        {showPreview && (
          <div className="min-h-[460px] overflow-y-auto bg-card p-5">
            <div className="mb-3 pb-2 border-b border-border flex items-center justify-between text-xs font-bold text-muted-foreground uppercase tracking-wider">
              <span>Xem trước kết quả render:</span>
              <span className="text-xs text-success font-mono">● Trực tiếp</span>
            </div>
            <div
              className="prose-article"
              dangerouslySetInnerHTML={{ __html: value }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
