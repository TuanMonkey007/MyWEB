import { ArrowDownLeft, ArrowUpRight, BarChart3, CreditCard, PieChart, TrendingUp, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getWalletsWithBalances, getIncomeExpenseTotals } from "@/lib/balance";
import {
  currentMonthRange,
  getExpenseByCategory,
  getMonthlySeries,
} from "@/lib/reports";
import { formatVND } from "@/lib/format";
import { ExpenseDonut } from "@/components/charts/expense-donut";
import { MonthlyChart } from "@/components/charts/monthly-chart";
import { QuickAddButtons } from "@/components/forms/quick-add";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { from, to } = currentMonthRange();
  const [wallets, monthTotals, byCategory, monthly, categories] =
    await Promise.all([
      getWalletsWithBalances(),
      getIncomeExpenseTotals(from, to),
      getExpenseByCategory(from, to),
      getMonthlySeries(6),
      prisma.category.findMany({ orderBy: [{ kind: "asc" }, { name: "asc" }] }),
    ]);

  const totalAssets = wallets.reduce((sum, w) => sum + w.balance, 0);
  const monthLabel = `${from.getMonth() + 1}/${from.getFullYear()}`;
  const maxBalance = Math.max(...wallets.map((w) => Math.abs(w.balance)), 1);

  return (
    <div className="space-y-6">
      {/* SECTION HEADER — PHONG CÁCH NEO-BRUTALIST EDITORIAL */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="icon-tile size-10 tile-emerald">
              <BarChart3 className="size-5" />
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                Tổng quan tài chính cá nhân — Tháng {monthLabel}
              </h1>
              <p className="text-xs text-muted-foreground font-medium">
                Theo dõi chi tiết số dư ví, đối soát dòng tiền thu chi và phân bổ danh mục theo thời gian thực
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <QuickAddButtons
              wallets={wallets.map((w) => ({ id: w.id, name: w.name }))}
              expenseCategories={categories
                .filter((c) => c.kind === "EXPENSE")
                .map((c) => ({ id: c.id, name: c.name }))}
              incomeCategories={categories
                .filter((c) => c.kind === "INCOME")
                .map((c) => ({ id: c.id, name: c.name }))}
            />
          </div>
        </div>
      </div>

      {/* 4 KPI CARDS — NEO-BRUTALIST VỚI VIỀN ĐEN VÀ BÓNG KHỐI CỨNG */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Card 1: Tổng tiền */}
        <div className="rounded-xl border border-border bg-card p-4.5 shadow-card transition-all">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Tổng tài sản khả dụng
            </p>
            <div className="rounded-lg border border-border bg-accent p-1 text-primary">
              <Wallet className="size-3.5" />
            </div>
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold tabular-nums tracking-tight text-foreground">
            {formatVND(totalAssets)}
          </p>
          <p className="mt-1 text-xs font-semibold text-muted-foreground">
            Trên tổng số {wallets.length} ví hoạt động
          </p>
        </div>

        {/* Card 2: Thu tháng */}
        <div className="rounded-xl border border-border bg-card p-4.5 shadow-card transition-all">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Thu tháng {monthLabel}
            </p>
            <div className="rounded-lg border border-border bg-success/10 p-1 text-emerald-700 dark:text-emerald-400">
              <ArrowDownLeft className="size-3.5" />
            </div>
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold tabular-nums tracking-tight text-emerald-700 dark:text-emerald-400">
            +{formatVND(monthTotals.income)}
          </p>
          <p className="mt-1 text-xs font-semibold text-muted-foreground">
            Dòng tiền vào trong kỳ
          </p>
        </div>

        {/* Card 3: Chi tháng */}
        <div className="rounded-xl border border-border bg-card p-4.5 shadow-card transition-all">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Chi tháng {monthLabel}
            </p>
            <div className="rounded-lg border border-border bg-accent p-1 text-primary">
              <ArrowUpRight className="size-3.5" />
            </div>
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold tabular-nums tracking-tight text-primary">
            -{formatVND(monthTotals.expense)}
          </p>
          <p className="mt-1 text-xs font-semibold text-muted-foreground">
            Chênh lệch: {formatVND(monthTotals.income - monthTotals.expense)}
          </p>
        </div>

        {/* Card 4: Số ví */}
        <div className="rounded-xl border border-border bg-card p-4.5 shadow-card transition-all">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Số tài khoản / Ví
            </p>
            <div className="rounded-lg border border-border bg-muted p-1 text-foreground">
              <CreditCard className="size-3.5" />
            </div>
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold tabular-nums tracking-tight text-foreground">
            {wallets.length} ví
          </p>
          <p className="mt-1 text-xs font-semibold text-muted-foreground">
            Tiền mặt, ngân hàng, thẻ tín dụng
          </p>
        </div>
      </div>

      {/* BẢNG SỐ DƯ TỪNG VÍ — PHONG CÁCH BẢNG KÊ CHUYÊN NGHIỆP NEO-BRUTALIST */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center space-x-3">
            <div className="icon-tile size-8 tile-emerald">
              <CreditCard className="size-4" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-foreground">
                Chi tiết số dư & tỷ trọng từng tài khoản
              </h2>
              <p className="text-xs text-muted-foreground font-medium">
                Bảng đối soát số dư thực tế theo các nguồn tiền đang quản lý
              </p>
            </div>
          </div>
          <div className="text-xs font-bold text-foreground">
            Đơn vị tính: <strong className="font-bold text-primary">VNĐ</strong>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-sm">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted text-xs font-bold uppercase tracking-wider text-foreground">
                <th className="py-2.5 px-3 text-center w-12">STT</th>
                <th className="py-2.5 px-4">Tên ví / Tài khoản</th>
                <th className="py-2.5 px-4 w-64">Phân bổ tỷ trọng</th>
                <th className="py-2.5 px-4 text-right w-44">Số dư khả dụng</th>
                <th className="py-2.5 px-3 text-center w-28">Trạng thái</th>
              </tr>
              {/* DÒNG TỔNG CỘNG */}
              <tr className="border-b border-border bg-muted/40 font-bold text-foreground dark:bg-card">
                <td className="py-2.5 px-3 text-center">—</td>
                <td className="py-2.5 px-4 font-bold">
                  Tổng cộng ({wallets.length} ví)
                </td>
                <td className="py-2.5 px-4">
                  <div className="h-2.5 w-full bg-muted border border-border rounded-none overflow-hidden">
                    <div className="h-full bg-primary w-full" />
                  </div>
                </td>
                <td className="py-2.5 px-4 text-right font-bold text-foreground tabular-nums text-xs sm:text-sm">
                  {formatVND(totalAssets)}
                </td>
                <td className="py-2.5 px-3 text-center">
                  <span className="inline-block px-2 py-0.5 rounded-lg text-xs font-bold uppercase bg-success/10 text-success border-1.5 border-border shadow-sm">
                    Khớp số liệu
                  </span>
                </td>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {wallets.map((w, idx) => {
                const ratio = totalAssets > 0 ? Math.max(0, (w.balance / totalAssets) * 100) : 0;
                return (
                  <tr key={w.id} className="hover:bg-muted/60 dark:hover:bg-muted transition-colors">
                    <td className="py-2.5 px-3 text-center text-muted-foreground font-bold">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-4 font-bold text-foreground">
                      <div className="flex items-center gap-2">
                        <Wallet className="size-3.5 text-primary" />
                        <span>{w.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="h-2.5 flex-1 bg-muted border border-border rounded-none overflow-hidden">
                          <div
                            className={cn(
                              "h-full",
                              w.balance < 0 ? "bg-rose-500" : "bg-primary"
                            )}
                            style={{
                              width: `${Math.min(
                                (Math.abs(w.balance) / maxBalance) * 100,
                                100
                              )}%`,
                            }}
                          />
                        </div>
                        <span className="text-xs text-foreground w-10 text-right font-bold tabular-nums">
                          {ratio.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-4 text-right font-bold tabular-nums border-r border-border",
                        w.balance < 0 ? "text-rose-600 dark:text-rose-400" : "text-foreground"
                      )}
                    >
                      {formatVND(w.balance)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-block px-2 py-0.5 rounded-lg text-xs font-bold uppercase bg-muted text-foreground border border-border">
                        Hoạt động
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2 BIỂU ĐỒ BÁO CÁO TRỰC QUAN */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center space-x-2.5 border-b border-border pb-3">
            <div className="icon-tile size-8 tile-emerald">
              <PieChart className="size-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-foreground">
                Cơ cấu chi tiêu theo danh mục — Tháng {monthLabel}
              </h3>
              <p className="text-xs text-muted-foreground font-medium">Tỷ lệ các khoản chi phát sinh trong kỳ</p>
            </div>
          </div>
          <div className="pt-2">
            <ExpenseDonut
              data={byCategory.map((s) => ({ name: s.name, amount: s.amount }))}
            />
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center space-x-2.5 border-b border-border pb-3">
            <div className="icon-tile size-8 tile-emerald">
              <TrendingUp className="size-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-foreground">
                Xu hướng dòng tiền thu — chi 6 tháng gần nhất
              </h3>
              <p className="text-xs text-muted-foreground font-medium">So sánh đối soát luân chuyển dòng tiền</p>
            </div>
          </div>
          <div className="pt-2">
            <MonthlyChart data={monthly} />
          </div>
        </div>
      </div>
    </div>
  );
}
