"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSite } from "@/server/actions/site.actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

type SiteRow = { id: string; name: string; address: string | null; active: boolean };

export function SiteRegister({
  sites,
  selectedId,
  assets,
  inspections,
  canAdd,
}: {
  sites: SiteRow[];
  selectedId: string | null;
  assets: Array<{ id: string; name: string }>;
  inspections: Array<{ id: string; title: string; scheduledDate: string }>;
  canAdd: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const result = await createSite({ name, address });
    setBusy(false);
    if (!result.success) {
      toast({ variant: "destructive", title: "Could not add the site", description: result.error });
      return;
    }
    setName("");
    setAddress("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Sites</h1>
        <p className="text-sm text-muted-foreground">
          One company, every workplace. Filter equipment and inspections by site. HSWA 1974 section 2.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant={selectedId ? "outline" : "default"} className={selectedId ? "bg-transparent" : undefined} asChild>
          <Link href="/dashboard/sites">All sites</Link>
        </Button>
        {sites.map((site) => (
          <Button key={site.id} variant={selectedId === site.id ? "default" : "outline"} className={selectedId === site.id ? undefined : "bg-transparent"} asChild>
            <Link href={`/dashboard/sites?site=${site.id}`}>{site.name}</Link>
          </Button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Equipment</CardTitle></CardHeader>
          <CardContent className="text-sm">
            {assets.length === 0 ? "No equipment for this view." : assets.map((asset) => <p key={asset.id}>{asset.name}</p>)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Inspections</CardTitle></CardHeader>
          <CardContent className="text-sm">
            {inspections.length === 0
              ? "No inspections for this view."
              : inspections.map((inspection) => <p key={inspection.id}>{inspection.title}</p>)}
          </CardContent>
        </Card>
      </div>
      {canAdd ? (
        <form onSubmit={onCreate} className="max-w-md space-y-3">
          <h2 className="font-semibold">Add a site</h2>
          <div className="space-y-2">
            <Label htmlFor="site-name">Name</Label>
            <Input id="site-name" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="site-address">Address</Label>
            <Input id="site-address" value={address} onChange={(event) => setAddress(event.target.value)} />
          </div>
          <Button type="submit" disabled={busy}>Save site</Button>
        </form>
      ) : null}
    </div>
  );
}
