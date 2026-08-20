import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const environment = process.argv[2];
if (!["development", "production"].includes(environment)) {
  throw new Error("Usage: node scripts/build-hubspot-project.mjs <development|production>");
}

if (!process.env.PUBLIC_BASE_URL) {
  throw new Error("PUBLIC_BASE_URL is required to build the HubSpot project");
}

const publicBaseUrl = new URL(process.env.PUBLIC_BASE_URL);
if (publicBaseUrl.protocol !== "https:") {
  throw new Error("HubSpot webhook targets must use HTTPS");
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDir = path.join(root, ".hubspot-build", environment);
const appDir = path.join(outputDir, "src", "app");
const webhookDir = path.join(appDir, "webhooks");
const suffix = environment === "development" ? "dev" : "prod";

const files = new Map([
  [path.join(outputDir, "hsproject.json"), {
    name: `hubspot-slack-example-${suffix}`,
    srcDir: "src",
    platformVersion: "2026.03",
  }],
  [path.join(appDir, "app-hsmeta.json"), {
    uid: `hubspot_slack_example_${suffix}`,
    type: "app",
    config: {
      description: `Minimal HubSpot to Slack integration (${environment}).`,
      name: `HubSpot Slack Example (${suffix})`,
      distribution: "private",
      auth: {
        type: "static",
        requiredScopes: ["crm.objects.deals.read"],
      },
      permittedUrls: { fetch: [], iframe: [], img: [] },
      support: {
        supportEmail: "replace-me@example.com",
        documentationUrl: "https://github.com/Joehl1103/hubspot-slack-example",
        supportUrl: "https://github.com/Joehl1103/hubspot-slack-example/issues",
      },
    },
  }],
  [path.join(webhookDir, "deal-webhooks-hsmeta.json"), {
    uid: `deal_webhooks_${suffix}`,
    type: "webhooks",
    config: {
      settings: {
        targetUrl: `${publicBaseUrl.toString().replace(/\/$/, "")}/webhooks/hubspot`,
        maxConcurrentRequests: 10,
      },
      subscriptions: {
        crmObjects: [{
          subscriptionType: "object.creation",
          objectType: "deal",
          active: true,
        }],
      },
    },
  }],
]);

await fs.rm(outputDir, { recursive: true, force: true });
for (const [filePath, contents] of files) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(contents, null, 2)}\n`);
}

console.log(`Built HubSpot ${environment} project at ${outputDir}`);
