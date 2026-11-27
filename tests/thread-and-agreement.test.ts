import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ALL_INCLUDED_AGREEMENT,
  agreedPackageAmount,
  agreementInvoiceLines,
  aiEnabledForAgreement,
} from "../src/lib/commercial-agreement";
import { correctiveNeedsOrigin, neighbourIds, otherEnd, type RecordLinkRow } from "../src/lib/record-link";
import { preUseOpensAction, scoreKnowledgeCheck, usersInDepartment } from "../src/lib/knowledge-check";
import { ALL_ISO_CLAUSES } from "../src/features/iso/lib/clauses";
import { EMPTY_ISO_SNAPSHOT, evaluateIsoClauses } from "../src/features/iso/lib/evidence";
import { approvalBlockReason } from "../src/features/iso/lib/iso-93";

describe("agreed package invoice", () => {
  it("bills everything at £29 and keeps a quoted AI line separate", () => {
    assert.equal(agreedPackageAmount(ALL_INCLUDED_AGREEMENT), 29);
    assert.equal(aiEnabledForAgreement("included", true), true);
    assert.equal(aiEnabledForAgreement("off", true), false);
    const lines = agreementInvoiceLines({ ...ALL_INCLUDED_AGREEMENT, aiMode: "quoted", aiQuoteGbp: 10 });
    assert.equal(lines[0]?.unitAmount, 29);
    assert.equal(lines[1]?.description, "HSEQ Nova — AI");
    assert.equal(lines[1]?.unitAmount, 10);
  });

  it("does not add an AI line when AI is included in the package", () => {
    assert.equal(agreementInvoiceLines(ALL_INCLUDED_AGREEMENT).length, 1);
  });
});

describe("record links and checks", () => {
  it("finds the neighbour in either direction", () => {
    const links: RecordLinkRow[] = [
      {
        id: "1",
        fromType: "incident",
        fromId: "inc",
        toType: "risk",
        toId: "risk-1",
        relation: "follows",
      },
    ];
    assert.equal(neighbourIds(links, "risk", "risk-1").length, 1);
    assert.deepEqual(otherEnd(links[0]!, "risk", "risk-1"), { type: "incident", id: "inc" });
  });

  it("requires an origin for a corrective action and opens an action on a failed check", () => {
    assert.equal(correctiveNeedsOrigin("CORRECTIVE", { assetInspectionId: null }), true);
    assert.equal(correctiveNeedsOrigin("CORRECTIVE", { assetInspectionId: "chk" }), false);
    assert.equal(correctiveNeedsOrigin("IMPROVEMENT", {}), false);
    assert.equal(preUseOpensAction("PASS"), false);
    assert.equal(preUseOpensAction("FAIL"), true);
  });

  it("scores a knowledge check and assigns a department", () => {
    assert.deepEqual(scoreKnowledgeCheck([{ correctIndex: 1, chosenIndex: 1 }, { correctIndex: 0, chosenIndex: 1 }], 80), {
      scorePercent: 50,
      passed: false,
    });
    assert.deepEqual(usersInDepartment([{ id: "a", department: "Yard" }, { id: "b", department: "Office" }], "yard"), ["a"]);
  });
});

describe("ISO depth", () => {
  it("includes ISO 14001 and does not treat a bare risk count as covered", () => {
    assert.ok(ALL_ISO_CLAUSES.some((clause) => clause.id === "14001-6.1.2"));
    assert.ok(ALL_ISO_CLAUSES.some((clause) => clause.id === "45001-6.1.2.1"));
    const risks = evaluateIsoClauses({ ...EMPTY_ISO_SNAPSHOT, riskAssessmentCount: 3 }).find(
      (item) => item.clause.id === "45001-6.1.2",
    );
    assert.equal(risks?.level, "partial");
    const complete = evaluateIsoClauses({ ...EMPTY_ISO_SNAPSHOT, riskAssessmentCount: 1, riskCompleteCount: 1 }).find(
      (item) => item.clause.evidenceKey === "risks" && item.clause.standard === "ISO_45001" && item.clause.clause === "6.1.2",
    );
    assert.equal(complete?.level, "covered");
  });

  it("blocks management review approval without a decision that can become an action", () => {
    assert.ok(approvalBlockReason("APPROVED", []));
    assert.equal(approvalBlockReason("APPROVED", [{ title: "Review permits", ownerId: "user-1" }]), null);
    assert.equal(approvalBlockReason("COMPLETED", []), null);
  });
});
