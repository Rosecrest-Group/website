import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cpr35WorkflowSections, missingForAccessRequest } from "./cpr35Layout";
import { CPR35_B2B_STAGES, CPR35_B2C_STAGES, stageMoveEmailWarning } from "./jobStages";

const job = (stage: string, over = {}) => ({ stage, clientType: "B2B", matterType: "HOUSING_DISREPAIR", ...over });
const shown = (stage: string, over = {}) =>
  Object.entries(cpr35WorkflowSections(job(stage, over))).filter(([, on]) => on).map(([key]) => key);

describe("cpr35WorkflowSections", () => {
  it("shows something to do at every stage", () => {
    for (const stage of new Set([...CPR35_B2B_STAGES, ...CPR35_B2C_STAGES])) {
      assert.ok(shown(stage).length > 0, stage);
    }
  });

  it("keeps the access contact in view from the start of arranging until the visit", () => {
    for (const stage of ["PAID", "MATTER_READY", "ACCESS_REQUESTED", "ACCESS_CONFIRMED", "INSPECTION_BOOKED"]) {
      assert.deepEqual(shown(stage), ["access", "inspection"], stage);
    }
  });

  it("brings matter details back while the client or matter type is missing", () => {
    assert.ok(shown("PAID", { matterType: null }).includes("matter"));
    assert.deepEqual(shown("CANCELLED", { matterType: null }), []);
  });

  it("treats the old drafting stage as data upload", () => {
    assert.deepEqual(shown("REPORT_DRAFTING"), ["documents", "report"]);
  });
});

describe("missingForAccessRequest", () => {
  const ready = { inspectionDate: "2026-12-19", inspectionWindow: "8am–1pm", parties: [{ isAccessContact: true }] };

  it("is empty when the request can be sent", () => {
    assert.deepEqual(missingForAccessRequest(ready), []);
  });

  it("does not count a party who does not give access", () => {
    assert.equal(missingForAccessRequest({ ...ready, parties: [{ isAccessContact: false }] }).length, 1);
  });

  it("needs both the date and the window", () => {
    assert.equal(missingForAccessRequest({ ...ready, inspectionWindow: " " }).length, 1);
    assert.equal(missingForAccessRequest({}).length, 2);
  });
});

describe("stageMoveEmailWarning", () => {
  it("does not promise a client email when a B2B CPR35 is booked", () => {
    assert.match(stageMoveEmailWarning("INSPECTION_BOOKED", "CPR_35_REPORT", "B2B") ?? "", /does not email anyone/);
  });

  it("still says the client is emailed for B2C CPR35 and Level 1-3 jobs", () => {
    assert.match(stageMoveEmailWarning("INSPECTION_BOOKED", "CPR_35_REPORT", "B2C") ?? "", /emails the client/);
    assert.match(stageMoveEmailWarning("INSPECTION_BOOKED", "HOMEBUYER_REPORT") ?? "", /surveyor in copy/);
  });
});
