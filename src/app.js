import { getDeal, isValidHubSpotRequest } from "./hubspot.js";
import { createDealMessage, postToSlack } from "./slack.js";

const MAX_BODY_BYTES = 1_000_000;

async function readBody(request) {
  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new Error("Request body is too large");
    chunks.push(chunk);
  }

  return Buffer.concat(chunks).toString("utf8");
}

function sendJson(response, status, body) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

export function createRequestHandler(config, dependencies = {}) {
  const fetchDeal = dependencies.getDeal || getDeal;
  const sendToSlack = dependencies.postToSlack || postToSlack;

  return async function handleRequest(request, response) {
    try {
      if (request.method === "GET" && request.url === "/health") {
        return sendJson(response, 200, { status: "ok", environment: config.appEnv });
      }

      if (request.method === "POST" && request.url === "/test/slack") {
        if (!config.enableTestEndpoint) {
          return sendJson(response, 404, { error: "Not found" });
        }

        const event = { objectId: "local-test" };
        const deal = {
          properties: { dealname: "Local smoke test", amount: "1000", dealstage: "test" },
        };
        await sendToSlack(config.slackWebhookUrl, createDealMessage(deal, event, config.appEnv));
        return sendJson(response, 200, { status: "sent" });
      }

      if (request.method !== "POST" || request.url !== "/webhooks/hubspot") {
        return sendJson(response, 404, { error: "Not found" });
      }

      const rawBody = await readBody(request);
      const timestamp = request.headers["x-hubspot-request-timestamp"];
      const signature = request.headers["x-hubspot-signature-v3"];
      const requestUrl = `${config.publicBaseUrl}${request.url}`;
      const valid = isValidHubSpotRequest({
        method: request.method,
        url: requestUrl,
        body: rawBody,
        timestamp,
        signature,
        clientSecret: config.hubspotClientSecret,
      });

      if (!valid) {
        return sendJson(response, 401, { error: "Invalid HubSpot signature" });
      }

      const events = JSON.parse(rawBody);
      const dealEvents = events.filter((event) =>
        event.subscriptionType === "deal.creation"
        || event.subscriptionType === "object.creation");

      for (const event of dealEvents) {
        const deal = await fetchDeal(event.objectId, config.hubspotAccessToken);
        const message = createDealMessage(deal, event, config.appEnv);
        await sendToSlack(config.slackWebhookUrl, message);
      }

      return sendJson(response, 200, { status: "accepted", eventsProcessed: dealEvents.length });
    } catch (error) {
      console.error(error);
      return sendJson(response, 500, { error: "Internal server error" });
    }
  };
}
