import assert from "node:assert/strict";
import test from "node:test";
import { createV3Signature, isValidHubSpotRequest } from "../src/hubspot.js";

test("accepts a current, matching HubSpot v3 signature", () => {
  const request = {
    method: "POST",
    url: "https://example.com/webhooks/hubspot",
    body: '[{"objectId":123}]',
    timestamp: "1700000000000",
    clientSecret: "secret",
  };
  const signature = createV3Signature(request);

  assert.equal(isValidHubSpotRequest({
    ...request,
    signature,
    now: 1700000000000,
  }), true);
});

test("rejects an expired HubSpot signature", () => {
  const request = {
    method: "POST",
    url: "https://example.com/webhooks/hubspot",
    body: "[]",
    timestamp: "1700000000000",
    clientSecret: "secret",
  };

  assert.equal(isValidHubSpotRequest({
    ...request,
    signature: createV3Signature(request),
    now: 1700000300001,
  }), false);
});
