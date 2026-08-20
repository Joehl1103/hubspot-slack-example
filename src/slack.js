function displayAmount(value) {
  if (value === undefined || value === null || value === "") return "Not set";
  const amount = Number(value);
  return Number.isFinite(amount) ? amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  }) : String(value);
}

export function createDealMessage(deal, event, appEnv) {
  const name = deal.properties?.dealname || `Deal ${event.objectId}`;
  const amount = displayAmount(deal.properties?.amount);
  const stage = deal.properties?.dealstage || "Not set";
  const text = `[${appEnv}] New HubSpot deal: ${name} (${amount})`;

  return {
    text,
    blocks: [
      {
        type: "header",
        text: { type: "plain_text", text: "New HubSpot deal", emoji: true },
      },
      {
        type: "section",
        fields: [
          { type: "mrkdwn", text: `*Name*\n${name}` },
          { type: "mrkdwn", text: `*Amount*\n${amount}` },
          { type: "mrkdwn", text: `*Stage*\n${stage}` },
          { type: "mrkdwn", text: `*Environment*\n${appEnv}` },
        ],
      },
      {
        type: "context",
        elements: [{ type: "mrkdwn", text: `HubSpot deal ID: ${event.objectId}` }],
      },
    ],
  };
}

export async function postToSlack(webhookUrl, message, fetchImpl = fetch) {
  const response = await fetchImpl(webhookUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(message),
  });

  if (!response.ok) {
    const responseBody = await response.text();
    throw new Error(`Slack webhook failed with HTTP ${response.status}: ${responseBody}`);
  }
}
