import assert from "node:assert/strict";
import test from "node:test";
import { createDealMessage, postToSlack } from "../src/slack.js";

test("formats a useful Slack fallback message", () => {
  const message = createDealMessage(
    { properties: { dealname: "Example deal", amount: "2500", dealstage: "qualified" } },
    { objectId: 123 },
    "development",
  );

  assert.equal(message.text, "[development] New HubSpot deal: Example deal ($2,500.00)");
  assert.equal(message.blocks[2].elements[0].text, "HubSpot deal ID: 123");
});

test("posts JSON to the configured Slack webhook", async () => {
  let request;
  const fetchImpl = async (url, options) => {
    request = { url, options };
    return { ok: true };
  };

  await postToSlack("https://hooks.slack.com/services/test", { text: "hello" }, fetchImpl);

  assert.equal(request.options.method, "POST");
  assert.equal(request.options.body, '{"text":"hello"}');
});
