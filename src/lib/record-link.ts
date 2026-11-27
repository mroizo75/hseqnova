export const RECORD_TYPES = [
  "risk",
  "sja",
  "incident",
  "document",
  "routine",
  "inspectionFinding",
  "measure",
  "assetInspection",
  "environmentalAspect",
  "training",
] as const;

export type RecordType = (typeof RECORD_TYPES)[number];

export const RECORD_RELATIONS = ["follows", "controlledBy", "evidence", "procedure"] as const;
export type RecordRelation = (typeof RECORD_RELATIONS)[number];

export type RecordLinkRow = {
  id: string;
  fromType: RecordType;
  fromId: string;
  toType: RecordType;
  toId: string;
  relation: RecordRelation;
};

export function isRecordType(value: string): value is RecordType {
  return (RECORD_TYPES as readonly string[]).includes(value);
}

export function isRecordRelation(value: string): value is RecordRelation {
  return (RECORD_RELATIONS as readonly string[]).includes(value);
}

export function neighbourIds(links: readonly RecordLinkRow[], type: RecordType, id: string): RecordLinkRow[] {
  return links.filter(
    (link) =>
      (link.fromType === type && link.fromId === id) || (link.toType === type && link.toId === id),
  );
}

export function otherEnd(link: RecordLinkRow, type: RecordType, id: string): { type: RecordType; id: string } {
  if (link.fromType === type && link.fromId === id) {
    return { type: link.toType, id: link.toId };
  }
  return { type: link.fromType, id: link.fromId };
}

export function correctiveNeedsOrigin(
  category: string,
  origins: Record<string, string | null | undefined>,
): boolean {
  if (category !== "CORRECTIVE") return false;
  return !Object.values(origins).some((value) => Boolean(value));
}
