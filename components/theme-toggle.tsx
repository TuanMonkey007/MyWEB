"use client";

import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-8 text-muted-foreground"
      title="Đổi sáng/tối"
      aria-label="Đổi giao diện sáng hoặc tối"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      {/* Hiện icon bằng CSS theo lớp .dark — server không biết chế độ đang dùng,
          rẽ nhánh theo resolvedTheme khi render sẽ gây lỗi hydration */}
      <Sun className="hidden size-4 dark:block" />
      <Moon className="size-4 dark:hidden" />
    </Button>
  );
}
