import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { groupCompaniesBySource } from "../src/features/crm/lib/sources";

describe("CRM sources", () => {
  it("groups companies under the source they came from", () => {
    const groups = groupCompaniesBySource([
      { name: "Alder", source: "WEBSITE" },
      { name: "Pike", source: "REFERRAL" },
      { name: "Quay", source: "WEBSITE" },
    ]);
    assert.deepEqual(
      groups.map((group) => [group.source, group.companies.map((company) => company.name)]),
      [
        ["WEBSITE", ["Alder", "Quay"]],
        ["REFERRAL", ["Pike"]],
      ],
    );
  });

  it("puts an unknown source with Other", () => {
    const groups = groupCompaniesBySource([{ name: "Yard", source: "FACEBOOK" }]);
    assert.equal(groups.length, 1);
    assert.equal(groups[0]?.source, "OTHER");
    assert.equal(groups[0]?.companies[0]?.name, "Yard");
  });
});
