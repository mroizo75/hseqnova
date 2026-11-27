import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classifyInvoiceKinds, resolveInvoiceKinds } from "../src/lib/invoice-kind";

describe("invoice kinds", () => {
  it("marks a package and a course on the same invoice", () => {
    assert.deepEqual(
      classifyInvoiceKinds({
        description: "HSEQ Nova — agreed package × 1 @ £29.00\nWork at height and fall protection × 4 @ £180.00",
        source: "admin_invoice",
      }),
      ["SOFTWARE", "TRAINING"],
    );
  });

  it("marks a course-only booking, and a demo company as well", () => {
    assert.deepEqual(
      classifyInvoiceKinds({
        description: "Mobile elevating work platforms — workplace competence training",
        source: "training",
        registrationType: "DEMO",
      }),
      ["TRAINING", "DEMO"],
    );
  });

  it("replaces an untagged software default when the description is a course", () => {
    assert.deepEqual(
      resolveInvoiceKinds({
        stored: "SOFTWARE",
        description: "Pedestrian pallet trucks × 2 @ £95.00",
      }),
      ["TRAINING"],
    );
  });
});
