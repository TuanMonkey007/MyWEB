import { getWalletsWithBalances, getTotalAssets } from "@/lib/balance";
import { formatVND } from "@/lib/format";
import { WalletList } from "@/components/wallets/wallet-list";

export const dynamic = "force-dynamic";

export default async function WalletsPage() {
  const [wallets, totalAssets] = await Promise.all([
    getWalletsWithBalances(),
    getTotalAssets(),
  ]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-5 shadow-card">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Ví tiền & Nguồn vốn
        </h1>
        <p className="mt-1 text-xs sm:text-sm font-semibold text-muted-foreground">
          Tổng tài sản khả dụng:{" "}
          <span className="font-display text-lg sm:text-xl font-bold text-primary tabular-nums">
            {formatVND(totalAssets)}
          </span>
        </p>
      </div>

      <WalletList
        wallets={wallets.map((w) => ({
          id: w.id,
          name: w.name,
          type: w.type,
          initialBalance: w.initialBalance,
          balanceUSD: w.balanceUSD,
          exchangeRate: w.exchangeRate,
          adjustment: w.adjustment,
          notes: w.notes,
          url: w.url,
          balance: w.balance,
          transactionCount: w.transactionCount,
        }))}
      />
    </div>
  );
}
