import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { canonicalSiteOrigin } from "../src/lib/seo-config";
import { LEGACY_PUBLIC_REDIRECTS } from "../src/lib/seo-redirects";

const LIVE_PAGES = new Set([
  "/pricing",
  "/register",
  "/digital-safety-board",
  "/health-and-safety-policy",
  "/health-safety-software",
  "/news",
  "/news/:path*",
  "/training",
  "/riddor",
  "/about",
  "/rams",
  "/privacy",
  "/terms",
]);

describe("canonicalSiteOrigin", () => {
  it("uses the www host for the public site", () => {
    assert.equal(canonicalSiteOrigin(undefined), "https://www.hseqnova.co.uk");
    assert.equal(canonicalSiteOrigin("https://hseqnova.co.uk"), "https://www.hseqnova.co.uk");
    assert.equal(canonicalSiteOrigin("hseqnova.co.uk"), "https://www.hseqnova.co.uk");
  });

  it("leaves a local app URL unchanged", () => {
    assert.equal(canonicalSiteOrigin("http://localhost:3000"), "http://localhost:3000");
  });
});

describe("legacy public redirects", () => {
  it("sends every old URL to a live page about the same subject", () => {
    assert.ok(LEGACY_PUBLIC_REDIRECTS.length > 0);
    for (const redirect of LEGACY_PUBLIC_REDIRECTS) {
      assert.equal(redirect.permanent, true);
      assert.notEqual(redirect.destination, "/");
      assert.ok(LIVE_PAGES.has(redirect.destination), redirect.destination);
    }
  });

  it("keeps each old article on its own news address", () => {
    const article = LEGACY_PUBLIC_REDIRECTS.find((redirect) => redirect.source === "/blogg/:path*");
    assert.equal(article?.destination, "/news/:path*");
  });
});
