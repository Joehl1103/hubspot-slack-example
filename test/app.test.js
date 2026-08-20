import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";
import { createRequestHandler } from "../src/app.js";
import { createV3Signature } from "../src/hubspot.js";

const config = {
  appEnv: "test",
  publicBaseUrl: "https://example.com",
  hubspotClientSecret: "secret",
  hubspotAccessToken: "token",
  slackWebhookUrl: "https://hooks.slack.com/services/test",
  enableTestEndpoint: true,
};

async function withServer(handler, callback) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const { port } = server.address();
    await callback(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("health endpoint reports the environment", async () => {
  await withServer(createRequestHandler(config), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok", environment: "test" });
  });
});

test("test endpoint sends a synthetic Slack notification", async () => {
  const messages = [];
  const handler = createRequestHandler(config, {
    postToSlack: async (_url, message) => messages.push(message),
  });

  await withServer(handler, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/test/slack`, { method: "POST" });
    assert.equal(response.status, 200);
  });

  assert.equal(messages.length, 1);
  assert.match(messages[0].text, /Local smoke test/);
});

test("a signed generic deal webhook fetches the deal and notifies Slack", async () => {
  const body = JSON.stringify([{
    objectId: 456,
    objectTypeId: "0-3",
    subscriptionType: "object.creation",
  }]);
  const timestamp = String(Date.now());
  const signature = createV3Signature({
    method: "POST",
    url: "https://example.com/webhooks/hubspot",
    body,
    timestamp,
    clientSecret: config.hubspotClientSecret,
  });
  const messages = [];
  const handler = createRequestHandler(config, {
    getDeal: async (dealId, accessToken) => {
      assert.equal(dealId, 456);
      assert.equal(accessToken, "token");
      return { properties: { dealname: "Webhook deal", amount: "42", dealstage: "new" } };
    },
    postToSlack: async (_url, message) => messages.push(message),
  });

  await withServer(handler, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/webhooks/hubspot`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-hubspot-request-timestamp": timestamp,
        "x-hubspot-signature-v3": signature,
      },
      body,
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "accepted", eventsProcessed: 1 });
  });

  assert.equal(messages.length, 1);
  assert.match(messages[0].text, /Webhook deal/);
});
