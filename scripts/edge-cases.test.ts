import assert from "node:assert/strict";
import { addBusinessDays, classifyRunwayError, isStuck } from "../src/lib/pipeline";

let passed = 0;
const t = (name: string, fn: () => void) => {
  fn();
  passed++;
  console.log("ok -", name);
};

// Runway errors are sorted into what the studio can do about them
t("out of credits", () => assert.equal(classifyRunwayError('400 {"error":"You do not have enough credits to run this task."}'), "credits"));
t("bad key", () => assert.equal(classifyRunwayError("401 Unauthorized: invalid API key"), "auth"));
t("busy", () => assert.equal(classifyRunwayError("429 Too Many Requests"), "rate"));
t("flagged prompt", () => assert.equal(classifyRunwayError("Task failed content moderation"), "moderation"));
t("unknown", () => assert.equal(classifyRunwayError("500 Internal Server Error"), "other"));

// Due dates skip weekends and land at 5pm Pacific (01:00 UTC next day)
t("Thursday + 3 business days = Tuesday", () => {
  const d = addBusinessDays(new Date("2026-12-17T20:00:00Z"), 3); // Thu
  assert.equal(new Date(d.getTime() - 8 * 3600e3).toISOString().slice(0, 10), "2026-12-22");
});
t("Friday + 1 business day = Monday", () => {
  const d = addBusinessDays(new Date("2026-12-18T20:00:00Z"), 1); // Fri
  assert.equal(new Date(d.getTime() - 8 * 3600e3).toISOString().slice(0, 10), "2026-12-21");
});
t("Saturday + 1 business day = Monday", () => {
  const d = addBusinessDays(new Date("2026-12-19T20:00:00Z"), 1);
  assert.equal(new Date(d.getTime() - 8 * 3600e3).toISOString().slice(0, 10), "2026-12-21");
});

// Stuck detection only fires on early steps that haven't moved in 10 minutes
const ago = (min: number) => new Date(Date.now() - min * 60e3).toISOString();
t("researching for 15 min is stuck", () => assert.equal(isStuck({ status: "researching", updated_at: ago(15) }), true));
t("researching for 2 min is fine", () => assert.equal(isStuck({ status: "researching", updated_at: ago(2) }), false));
t("generating is never 'stuck' here", () => assert.equal(isStuck({ status: "generating", updated_at: ago(60) }), false));
t("waiting on founder is never stuck", () => assert.equal(isStuck({ status: "ready", updated_at: ago(600) }), false));

console.log(`\n${passed} passed`);
