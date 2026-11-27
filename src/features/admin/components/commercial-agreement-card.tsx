"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ADDON_PACKS } from "@/lib/billing-catalog";
import { ALL_INCLUDED_AGREEMENT, type AiCommercialMode, type AgreementInterval } from "@/lib/commercial-agreement";
import { saveCommercialAgreement } from "@/server/actions/commercial-agreement.actions";
import type { StoredCommercialAgreement } from "@/server/queries/commercial-agreement.queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

type CommercialAgreementCardProps = {
  tenantId: string;
  agreement: StoredCommercialAgreement | null;
};

export function CommercialAgreementCard({ tenantId, agreement }: CommercialAgreementCardProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [monthlyPriceGbp, setMonthlyPriceGbp] = useState(String(agreement?.monthlyPriceGbp ?? 29));
  const [billingInterval, setBillingInterval] = useState<AgreementInterval>(agreement?.billingInterval ?? "month");
  const [packIds, setPackIds] = useState<string[]>([...(agreement?.includedPackIds ?? [])]);
  const [aiMode, setAiMode] = useState<AiCommercialMode>(agreement?.aiMode ?? "off");
  const [aiQuoteGbp, setAiQuoteGbp] = useState(agreement?.aiQuoteGbp ? String(agreement.aiQuoteGbp) : "");
  const [saving, setSaving] = useState(false);

  function applyAllIncluded() {
    setMonthlyPriceGbp(String(ALL_INCLUDED_AGREEMENT.monthlyPriceGbp));
    setBillingInterval(ALL_INCLUDED_AGREEMENT.billingInterval);
    setPackIds([...ALL_INCLUDED_AGREEMENT.includedPackIds]);
    setAiMode(ALL_INCLUDED_AGREEMENT.aiMode);
    setAiQuoteGbp("");
  }

  function togglePack(id: string) {
    setPackIds((current) => (current.includes(id) ? current.filter((packId) => packId !== id) : [...current, id]));
  }

  async function onSave() {
    const price = Number(monthlyPriceGbp);
    const quote = aiQuoteGbp.trim() ? Number(aiQuoteGbp) : null;
    if (!Number.isFinite(price) || price <= 0) {
      toast({ variant: "destructive", title: "Enter a monthly price" });
      return;
    }
    setSaving(true);
    const result = await saveCommercialAgreement({
      tenantId,
      monthlyPriceGbp: price,
      billingInterval,
      includedPackIds: packIds,
      aiMode,
      aiQuoteGbp: quote,
    });
    setSaving(false);
    if (!result.success) {
      toast({ variant: "destructive", title: "Could not save the agreement", description: result.error });
      return;
    }
    toast({ title: "Agreement saved", description: `The company is billed £${result.price.toFixed(2)}.` });
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Agreed package</CardTitle>
        <CardDescription>
          Set what this company pays. The invoice on this page uses that price. Courses stay on their own invoice.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button type="button" variant="outline" className="bg-transparent" onClick={applyAllIncluded}>
          All included · £29/month
        </Button>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="agreed-price">Monthly price (GBP, ex VAT)</Label>
            <Input id="agreed-price" value={monthlyPriceGbp} onChange={(event) => setMonthlyPriceGbp(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="agreed-interval">Interval</Label>
            <select
              id="agreed-interval"
              className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              value={billingInterval}
              onChange={(event) => setBillingInterval(event.target.value as AgreementInterval)}
            >
              <option value="month">Month</option>
              <option value="year">Year (10% off)</option>
            </select>
          </div>
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Packs included</legend>
          {ADDON_PACKS.map((pack) => (
            <label key={pack.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={packIds.includes(pack.id)} onChange={() => togglePack(pack.id)} />
              {pack.name}
            </label>
          ))}
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">AI</legend>
          {(
            [
              ["off", "Off"],
              ["included", "Included in the monthly price"],
              ["quoted", "Separate offer"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex items-center gap-2 text-sm">
              <input type="radio" name="ai-mode" checked={aiMode === value} onChange={() => setAiMode(value)} />
              {label}
            </label>
          ))}
          {aiMode === "quoted" ? (
            <div className="space-y-2">
              <Label htmlFor="ai-quote">AI price (GBP, ex VAT)</Label>
              <Input id="ai-quote" value={aiQuoteGbp} onChange={(event) => setAiQuoteGbp(event.target.value)} />
            </div>
          ) : null}
        </fieldset>
        <Button type="button" onClick={onSave} disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Save agreement
        </Button>
      </CardContent>
    </Card>
  );
}
