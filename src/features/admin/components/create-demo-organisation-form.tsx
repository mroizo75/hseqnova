"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ADDON_PACKS, HSEQ_CORE } from "@/lib/billing-catalog";
import { SUPPORTED_INDUSTRIES } from "@/lib/industry-packages";
import { DEMO_DURATION_DAYS } from "@/lib/demo-access";
import { createDemoOrganisation } from "@/server/actions/admin-demo.actions";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

function formatGbp(amount: number): string {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(amount);
}

export function CreateDemoOrganisationForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [companyNumber, setCompanyNumber] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [industry, setIndustry] = useState("other");
  const [demoDays, setDemoDays] = useState("7");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    const result = await createDemoOrganisation({
      name,
      companyNumber: companyNumber || undefined,
      contactPerson,
      contactEmail,
      contactPhone: contactPhone || undefined,
      industry,
      demoDays: Number(demoDays),
      addonIds: ADDON_PACKS.map((pack) => pack.id),
    });
    setLoading(false);
    if (!result.success) {
      if ("tenantId" in result && result.tenantId) {
        toast({
          variant: "destructive",
          title: "Demo created — email not sent",
          description: result.error,
        });
        router.push(`/admin/tenants/${result.tenantId}`);
        router.refresh();
        return;
      }
      toast({ variant: "destructive", title: "Could not create demo", description: result.error });
      return;
    }
    toast({
      title: "Demo workspace created",
      description: `Login details sent to ${result.email}. Resend id ${result.resendId}. Access ends ${new Date(result.trialEndsAt).toLocaleDateString("en-GB")}.`,
    });
    router.push(`/admin/tenants/${result.tenantId}`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Company</CardTitle>
          <CardDescription>
            Creates a time-limited workspace. The client signs in and tries the product. They subscribe and pay
            in Stripe if they want to keep it.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="name">Organisation name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="companyNumber">Companies House number (optional)</Label>
            <Input
              id="companyNumber"
              value={companyNumber}
              onChange={(e) => setCompanyNumber(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Industry</Label>
            <Select value={industry} onValueChange={setIndustry}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SUPPORTED_INDUSTRIES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="contactPerson">Contact name</Label>
            <Input
              id="contactPerson"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              required
              minLength={2}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="contactEmail">Work email</Label>
            <Input
              id="contactEmail"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="contactPhone">Phone (optional)</Label>
            <Input id="contactPhone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Demo length</Label>
            <Select value={demoDays} onValueChange={setDemoDays}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DEMO_DURATION_DAYS.map((days) => (
                  <SelectItem key={days} value={String(days)}>
                    {days} days
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Included in this demo</CardTitle>
          <CardDescription>
            The demo includes every feature. A paid subscription is {formatGbp(HSEQ_CORE.monthlyPriceGbp)}/month for
            the whole system.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-lg border p-3">
            <p className="font-medium">{HSEQ_CORE.name}</p>
            <p className="text-sm text-muted-foreground">{HSEQ_CORE.description}</p>
          </div>
          {ADDON_PACKS.map((pack) => (
            <div key={pack.id} className="rounded-lg border p-3">
              <p className="font-medium">{pack.name}</p>
              <p className="text-sm text-muted-foreground">{pack.description} · included</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Button type="submit" disabled={loading}>
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        Create demo and email login
      </Button>
    </form>
  );
}
