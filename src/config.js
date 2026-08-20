const REQUIRED_KEYS = [
  "PUBLIC_BASE_URL",
  "HUBSPOT_CLIENT_SECRET",
  "HUBSPOT_ACCESS_TOKEN",
  "SLACK_WEBHOOK_URL",
];

export function loadConfig(env = process.env) {
  const missing = REQUIRED_KEYS.filter((key) => !env[key]);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  const publicBaseUrl = new URL(env.PUBLIC_BASE_URL);
  if (publicBaseUrl.protocol !== "https:" && publicBaseUrl.hostname !== "localhost") {
    throw new Error("PUBLIC_BASE_URL must use HTTPS unless it points to localhost");
  }

  return {
    appEnv: env.APP_ENV || "development",
    port: Number.parseInt(env.PORT || "3000", 10),
    publicBaseUrl: publicBaseUrl.toString().replace(/\/$/, ""),
    hubspotClientSecret: env.HUBSPOT_CLIENT_SECRET,
    hubspotAccessToken: env.HUBSPOT_ACCESS_TOKEN,
    slackWebhookUrl: env.SLACK_WEBHOOK_URL,
    enableTestEndpoint: env.ENABLE_TEST_ENDPOINT === "true",
  };
}
