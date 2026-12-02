import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getFundOptions } from "@/lib/procurement";
import { formatDate, formatVND } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { AttachmentList } from "@/components/procurement/attachment-list";
import { ExportMenu } from "@/components/procurement/export-menu";
import { ItemsTable } from "@/components/procurement/items-table";
import { ProposalActions } from "@/components/procurement/proposal-actions";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export default async function ProposalDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  const proposal = await prisma.proposal.findUnique({
    where: { id },
    include: {
      budgetYear: true,
      attachments: { orderBy: { createdAt: "asc" } },
      items: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: { attachments: { orderBy: { createdAt: "asc" } } },
      },
    },
  });
  if (!proposal) notFound();

  const fundOptions = await getFundOptions(proposal.budgetYearId);

  const active = proposal.items.filter((i) => i.status !== "CANCELLED");
  const totalProposed = active.reduce((s, i) => s + i.proposedAmount, 0);
  const totalActual = proposal.items
    .filter((i) => i.status === "PURCHASED")
    .reduce((s, i) => s + (i.actualAmount ?? 0), 0);

  return (
    <div className="space-y-6">
      <Link
        href="/procurement/proposals"
        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground border border-transparent hover:border-border px-2 py-1 rounded-lg transition-all"
      >
        <ArrowLeft className="size-4" /> Các đợt đề xuất
      </Link>

      <div className="rounded-xl border border-border bg-card p-5 shadow-card flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Đợt đề xuất #{proposal.number} — {formatDate(proposal.proposedAt)}
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-semibold text-muted-foreground">
            Năm ngân sách {proposal.budgetYear.year}
            {proposal.title ? ` · ${proposal.title}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportMenu proposalId={proposal.id} />
          <ProposalActions
            proposal={{
              id: proposal.id,
              number: proposal.number,
              title: proposal.title,
              proposedAt: proposal.proposedAt.toISOString(),
              notes: proposal.notes,
            }}
            budgetYearId={proposal.budgetYearId}
            itemCount={proposal.items.length}
          />
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-border bg-muted/40 p-3.5 shadow-sm dark:bg-card">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Tổng tiền đề xuất</div>
              <div className="font-display text-xl font-bold tabular-nums text-foreground mt-1">
                {formatVND(totalProposed)}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-accent p-3.5 shadow-sm dark:bg-card">
              <div className="text-xs font-bold uppercase tracking-wider text-primary">Đã chi thực tế (VAT)</div>
              <div className="font-display text-xl font-bold tabular-nums text-primary mt-1">
                {formatVND(totalActual)}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted p-3.5 shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Hạng mục</div>
              <div className="font-display text-xl font-bold tabular-nums text-foreground mt-1">
                {proposal.items.length} hạng mục
              </div>
            </div>
          </div>
          {proposal.notes && (
            <p className="text-xs sm:text-sm font-medium text-muted-foreground bg-muted p-3 rounded-lg border border-border">{proposal.notes}</p>
          )}
          <Separator className="border-t border-border" />
          <AttachmentList
            attachments={proposal.attachments.map((a) => ({
              id: a.id,
              fileName: a.fileName,
              mimeType: a.mimeType,
              size: a.size,
            }))}
            proposalId={proposal.id}
          />
        </CardContent>
      </Card>

      <ItemsTable
        proposalId={proposal.id}
        fundOptions={fundOptions}
        items={proposal.items.map((it) => ({
          id: it.id,
          name: it.name,
          fundId: it.fundId,
          unit: it.unit,
          quantity: it.quantity,
          specs: it.specs,
          reason: it.reason,
          status: it.status,
          proposedAmount: it.proposedAmount,
          actualAmount: it.actualAmount,
          purchasedAt: it.purchasedAt?.toISOString() ?? null,
          notes: it.notes,
          attachments: it.attachments.map((a) => ({
            id: a.id,
            fileName: a.fileName,
            mimeType: a.mimeType,
            size: a.size,
          })),
        }))}
      />
    </div>
  );
}
