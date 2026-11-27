import { TRAINING_COURSES } from "@/features/training-sales/lib/catalogue";
import { DEMO_REGISTRATION_TYPE } from "@/lib/demo-access";

export const INVOICE_KINDS = ["SOFTWARE", "TRAINING", "DEMO", "OTHER"] as const;

export type InvoiceKind = (typeof INVOICE_KINDS)[number];

export const INVOICE_KIND_LABEL: Record<InvoiceKind, string> = {
  SOFTWARE: "Software",
  TRAINING: "Training",
  DEMO: "Demo",
  OTHER: "Other",
};

const KIND_ORDER: InvoiceKind[] = ["SOFTWARE", "TRAINING", "DEMO", "OTHER"];

export function parseInvoiceKinds(value: string | null | undefined): InvoiceKind[] {
  if (!value) return [];
  const allowed = new Set<string>(INVOICE_KINDS);
  const found = value
    .split(",")
    .map((part) => part.trim().toUpperCase())
    .filter((part): part is InvoiceKind => allowed.has(part));
  return orderInvoiceKinds([...new Set(found)]);
}

export function formatInvoiceKinds(kinds: readonly InvoiceKind[]): string {
  return orderInvoiceKinds(kinds).join(",");
}

export function orderInvoiceKinds(kinds: readonly InvoiceKind[]): InvoiceKind[] {
  return KIND_ORDER.filter((kind) => kinds.includes(kind));
}

export function classifyInvoiceKinds(input: {
  description?: string | null;
  registrationType?: string | null;
  source?: string | null;
}): InvoiceKind[] {
  const text = (input.description ?? "").toLowerCase();
  const training =
    input.source === "training" ||
    text.includes("workplace competence training") ||
    TRAINING_COURSES.some((course) => text.includes(course.title.toLowerCase()));
  const software =
    input.source === "subscription" ||
    text.includes("agreed package") ||
    text.includes("hseq nova — ai") ||
    (!training && text.trim() === "");
  const demo = input.registrationType === DEMO_REGISTRATION_TYPE;
  const kinds: InvoiceKind[] = [];
  if (software) kinds.push("SOFTWARE");
  if (training) kinds.push("TRAINING");
  if (demo) kinds.push("DEMO");
  if (!software && !training) kinds.push("OTHER");
  return orderInvoiceKinds(kinds);
}

export function resolveInvoiceKinds(input: {
  stored?: string | null;
  description?: string | null;
  registrationType?: string | null;
  source?: string | null;
}): InvoiceKind[] {
  const inferred = classifyInvoiceKinds(input);
  const stored = parseInvoiceKinds(input.stored);
  if (stored.length === 0) return inferred;
  const storedIsUntaggedSoftware = stored.length === 1 && stored[0] === "SOFTWARE";
  const inferredIsMoreSpecific = inferred.some((kind) => kind !== "SOFTWARE" && kind !== "DEMO");
  if (storedIsUntaggedSoftware && inferredIsMoreSpecific) return inferred;
  if (input.registrationType === DEMO_REGISTRATION_TYPE && !stored.includes("DEMO")) {
    return orderInvoiceKinds([...stored, "DEMO"]);
  }
  return stored;
}
