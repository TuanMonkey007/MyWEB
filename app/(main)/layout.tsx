import { redirect } from "next/navigation";
import Link from "next/link";
import { CircleUser } from "lucide-react";
import { AppSidebar, AppBottomNav } from "@/components/app-nav";
import { getCurrentUser } from "@/lib/auth";
import { clientPermissions, userModules } from "@/lib/permissions";
import { getSettings } from "@/lib/settings";
import { PermissionsProvider } from "@/components/permissions-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { LogoutButton } from "@/components/logout-button";

export default async function MainLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [settings, user] = await Promise.all([getSettings(), getCurrentUser()]);
  if (!user) redirect("/login");

  const nav = {
    allowedModules: userModules(user),
    isAdmin: user.role === "ADMIN",
    userName: user.displayName || user.username,
    moduleOrder: settings.moduleOrder,
  };

  return (
    <PermissionsProvider permissions={clientPermissions(user)} isAdmin={user.role === "ADMIN"}>
      <div className="flex min-h-dvh flex-col text-foreground">
        <header className="sticky top-0 z-40 h-16 shrink-0 border-b border-border bg-background/80 backdrop-blur-md">
          <div className="flex h-full w-full items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <div className="icon-tile size-9 tile-brand text-[11px] font-bold tracking-wide">
                  HNF
                </div>
                <div>
                  <span className="block font-display text-sm sm:text-base font-bold leading-tight tracking-tight text-foreground">
                    {settings.platformName}
                  </span>
                  <span className="hidden text-xs font-semibold leading-tight text-muted-foreground sm:block">
                    Hệ thống Quản trị & Điều hành Dữ liệu Tập trung
                  </span>
                </div>
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/account"
                className="hidden min-h-9 items-center gap-2 rounded-xl border border-border px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:bg-primary/10 sm:flex"
              >
                <CircleUser className="size-3.5 text-primary" />
                <span>{nav.userName}</span>
              </Link>
              <div className="hidden h-5 w-px bg-border sm:block" />
              <ThemeToggle />
              <LogoutButton iconOnly />
            </div>
          </div>
        </header>

        <div className="flex flex-1 min-h-0">
          <AppSidebar
            platformName={settings.platformName}
            faviconPath={settings.faviconPath}
            {...nav}
          />
          <main className="min-w-0 flex-1 overflow-y-auto p-4 pb-24 sm:p-6 md:pb-10 lg:p-8">
            <div className="mx-auto w-full max-w-7xl space-y-6">
              {children}
            </div>
          </main>
          <AppBottomNav {...nav} />
        </div>
      </div>
    </PermissionsProvider>
  );
}
