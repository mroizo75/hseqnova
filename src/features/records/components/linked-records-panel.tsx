"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { linkRecords, type LinkedAttachment } from "@/server/actions/record-link.actions";
import { RECORD_TYPES, type RecordType } from "@/lib/record-link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

const LABELS: Record<RecordType, string> = {
  risk: "Risk",
  sja: "RAMS",
  incident: "Incident",
  document: "Document",
  routine: "Procedure",
  inspectionFinding: "Inspection finding",
  measure: "Action",
  assetInspection: "Daily check",
  environmentalAspect: "Environmental aspect",
  training: "Training",
};

type LinkedRecordsPanelProps = {
  recordType: RecordType;
  recordId: string;
  links: Array<{ id: string; type: string; recordId: string; relation: string }>;
  attachments: LinkedAttachment[];
};

export function LinkedRecordsPanel({ recordType, recordId, links, attachments }: LinkedRecordsPanelProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [toType, setToType] = useState<RecordType>("risk");
  const [toId, setToId] = useState("");
  const [busy, setBusy] = useState(false);

  async function onLink() {
    setBusy(true);
    const result = await linkRecords({
      fromType: recordType,
      fromId: recordId,
      toType,
      toId: toId.trim(),
      relation: toType === "routine" || toType === "document" ? "procedure" : "follows",
    });
    setBusy(false);
    if (!result.success) {
      toast({ variant: "destructive", title: "Could not link", description: result.error });
      return;
    }
    setToId("");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Linked records and photos</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {links.length === 0 ? <p className="text-sm text-muted-foreground">Nothing linked yet.</p> : null}
        <ul className="space-y-1 text-sm">
          {links.map((link) => (
            <li key={link.id}>
              {LABELS[link.type as RecordType] ?? link.type} · {link.relation}
            </li>
          ))}
        </ul>
        {attachments.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {attachments.map((file) => (
              <a key={file.id} href={`/api/files/${file.fileKey}`} target="_blank" rel="noopener noreferrer">
                {file.mime.startsWith("image") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/files/${file.fileKey}`} alt={file.name} className="h-24 w-full rounded-md object-cover" />
                ) : (
                  <span className="text-sm underline">{file.name}</span>
                )}
                <span className="mt-1 block text-xs text-muted-foreground">{file.sourceLabel}</span>
              </a>
            ))}
          </div>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-[160px_1fr_auto] sm:items-end">
          <div className="space-y-2">
            <Label htmlFor="link-type">Link to</Label>
            <select
              id="link-type"
              className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              value={toType}
              onChange={(event) => setToType(event.target.value as RecordType)}
            >
              {RECORD_TYPES.filter((type) => type !== recordType).map((type) => (
                <option key={type} value={type}>
                  {LABELS[type]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="link-id">Record id</Label>
            <Input id="link-id" value={toId} onChange={(event) => setToId(event.target.value)} />
          </div>
          <Button type="button" onClick={onLink} disabled={busy || toId.trim().length === 0}>
            Link
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
