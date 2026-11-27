"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { INVOICE_KIND_LABEL, type InvoiceKind } from "@/lib/invoice-kind";
import { deleteInvoice } from "@/server/actions/invoice.actions";
import { InvoiceStatusSelect } from "./invoice-status-select";
import { MoreHorizontal, Trash2, Check } from "lucide-react";
import type { InvoiceStatus } from "@prisma/client";

interface InvoiceWithTenant {
  id: string;
  tenantId: string | null;
  persisted?: boolean;
  engagementId?: string | null;
  kinds?: InvoiceKind[];
  invoiceNumber: string | null;
  amount: number;
  dueDate: Date;
  paidDate: Date | null;
  status: InvoiceStatus;
  period: string | null;
  description: string | null;
  stripeInvoiceId: string | null;
  createdAt: Date;
  tenant: {
    name: string;
    contactEmail: string | null;
    invoiceEmail: string | null;
  };
}

const KIND_CLASS: Record<InvoiceKind, string> = {
  SOFTWARE: "border-sky-300 bg-sky-50 text-sky-900",
  TRAINING: "border-emerald-300 bg-emerald-50 text-emerald-900",
  DEMO: "border-amber-300 bg-amber-50 text-amber-950",
  OTHER: "border-border bg-transparent text-foreground",
};

type FilterTab = "ALL" | InvoiceStatus;

const TABS: { value: FilterTab; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Not sent" },
  { value: "SENT", label: "Sent" },
  { value: "OVERDUE", label: "Overdue" },
  { value: "PAID", label: "Paid" },
  { value: "CANCELLED", label: "Cancelled" },
];

function getDaysUntilDue(dueDate: Date): number {
  const now = new Date();
  const due = new Date(dueDate);
  return Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function DueDateCell({ dueDate, status }: { dueDate: Date; status: InvoiceStatus }) {
  const days = getDaysUntilDue(dueDate);
  const formatted = new Date(dueDate).toLocaleDateString("en-GB");

  if (status === "PAID" || status === "CANCELLED") {
    return <span className="text-muted-foreground">{formatted}</span>;
  }

  if (days < 0) {
    return (
      <span className="text-destructive font-medium">
        {formatted}
        <span className="block text-xs">{Math.abs(days)} days overdue</span>
      </span>
    );
  }

  if (days <= 7) {
    return (
      <span className="text-orange-600 font-medium">
        {formatted}
        <span className="block text-xs">{days} days left</span>
      </span>
    );
  }

  return <span>{formatted}</span>;
}

interface InvoiceTableProps {
  invoices: InvoiceWithTenant[];
  exportedInvoiceIds?: string[];
}

export function InvoiceTable({ invoices, exportedInvoiceIds = [] }: InvoiceTableProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<FilterTab>("ALL");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = activeTab === "ALL"
    ? invoices
    : invoices.filter((inv) => inv.status === activeTab);

  const counts: Record<string, number> = {
    ALL: invoices.length,
    PENDING: invoices.filter((i) => i.status === "PENDING").length,
    SENT: invoices.filter((i) => i.status === "SENT").length,
    OVERDUE: invoices.filter((i) => i.status === "OVERDUE").length,
    PAID: invoices.filter((i) => i.status === "PAID").length,
    CANCELLED: invoices.filter((i) => i.status === "CANCELLED").length,
  };

  async function handleDelete(id: string) {
    setDeletingId(id);
    const result = await deleteInvoice(id);
    if (result.success) {
      toast({ title: "Invoice deleted" });
      router.refresh();
    } else {
      toast({
        variant: "destructive",
        title: "Could not delete invoice",
        description: result.error,
      });
    }
    setDeletingId(null);
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle>Invoices ({filtered.length})</CardTitle>
        </div>
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as FilterTab)}>
          <TabsList>
            {TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="text-xs">
                {tab.label}
                {counts[tab.value] > 0 && (
                  <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-[10px]">
                    {counts[tab.value]}
                  </Badge>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        {filtered.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            No invoices in this view
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice no.</TableHead>
                <TableHead>Organisation</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Due date</TableHead>
                <TableHead>Paid date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Export</TableHead>
                <TableHead className="w-[50px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((invoice) => (
                <TableRow
                  key={invoice.id}
                  className={
                    invoice.status === "OVERDUE"
                      ? "bg-destructive/5"
                      : invoice.status === "PAID"
                      ? "bg-green-50/50 dark:bg-green-950/10"
                      : undefined
                  }
                >
                  <TableCell className="font-mono text-sm">
                    {invoice.invoiceNumber || "-"}
                  </TableCell>
                  <TableCell>
                    <div>
                      {invoice.tenantId ? (
                        <Link href={`/admin/tenants/${invoice.tenantId}`} className="font-medium hover:underline">
                          {invoice.tenant.name}
                        </Link>
                      ) : invoice.engagementId ? (
                        <Link href={`/admin/crm/training/${invoice.engagementId}`} className="font-medium hover:underline">
                          {invoice.tenant.name}
                        </Link>
                      ) : (
                        <span className="font-medium">{invoice.tenant.name}</span>
                      )}
                      {(invoice.tenant.invoiceEmail || invoice.tenant.contactEmail) && (
                        <span className="block text-xs text-muted-foreground">
                          {invoice.tenant.invoiceEmail || invoice.tenant.contactEmail}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(invoice.kinds ?? []).map((kind) => (
                        <Badge key={kind} variant="outline" className={`text-[10px] ${KIND_CLASS[kind]}`}>
                          {INVOICE_KIND_LABEL[kind]}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                    {invoice.description || "-"}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    £{invoice.amount.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell>
                    <DueDateCell dueDate={invoice.dueDate} status={invoice.status} />
                  </TableCell>
                  <TableCell className="text-sm">
                    {invoice.paidDate
                      ? new Date(invoice.paidDate).toLocaleDateString("en-GB")
                      : "-"}
                  </TableCell>
                  <TableCell>
                    {invoice.persisted === false ? (
                      <span className="text-sm text-muted-foreground">
                        {invoice.status === "PAID" ? "Paid" : invoice.status === "CANCELLED" ? "Cancelled" : "Sent"}
                      </span>
                    ) : (
                      <InvoiceStatusSelect
                        invoiceId={invoice.id}
                        currentStatus={invoice.status}
                      />
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {invoice.period || "-"}
                  </TableCell>
                  <TableCell>
                    {exportedInvoiceIds.includes(invoice.id) && (
                      <Badge variant="outline" className="gap-1 text-green-700 border-green-300 bg-green-50 text-[10px]">
                        <Check className="h-3 w-3" />
                        Exported
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          disabled={invoice.persisted === false || !!invoice.stripeInvoiceId || deletingId === invoice.id}
                          onClick={() => handleDelete(invoice.id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          {invoice.stripeInvoiceId ? "Sent with Stripe" : "Delete invoice"}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
