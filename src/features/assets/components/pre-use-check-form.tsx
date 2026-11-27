"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { submitPreUseCheck } from "@/server/actions/daily-check.actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

type AssetOption = { id: string; name: string; category: string };

export function PreUseCheckForm({ assets }: { assets: AssetOption[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [assetId, setAssetId] = useState(assets[0]?.id ?? "");
  const [result, setResult] = useState<"PASS" | "CONDITIONAL_PASS" | "FAIL" | "REQUIRES_REPAIR">("PASS");
  const [findings, setFindings] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const saved = await submitPreUseCheck({ assetId, result, findings });
    setBusy(false);
    if (!saved.success) {
      toast({ variant: "destructive", title: "Could not save the check", description: saved.error });
      return;
    }
    toast({ title: result === "PASS" ? "Check passed" : "Defect sent to actions" });
    setFindings("");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="max-w-lg space-y-4">
      <div className="space-y-2">
        <Label htmlFor="asset">Equipment</Label>
        <select
          id="asset"
          className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm"
          value={assetId}
          onChange={(event) => setAssetId(event.target.value)}
        >
          {assets.map((asset) => (
            <option key={asset.id} value={asset.id}>
              {asset.name} ({asset.category.replaceAll("_", " ").toLowerCase()})
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="result">Result</Label>
        <select
          id="result"
          className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm"
          value={result}
          onChange={(event) => setResult(event.target.value as typeof result)}
        >
          <option value="PASS">Pass</option>
          <option value="CONDITIONAL_PASS">Conditional pass</option>
          <option value="FAIL">Fail</option>
          <option value="REQUIRES_REPAIR">Requires repair</option>
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="findings">What did you find?</Label>
        <Textarea id="findings" value={findings} onChange={(event) => setFindings(event.target.value)} rows={4} />
      </div>
      <Button type="submit" disabled={busy}>
        Save check
      </Button>
    </form>
  );
}
