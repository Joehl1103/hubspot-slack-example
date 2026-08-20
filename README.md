# HubSpot → Slack example

A deliberately small integration that sends a Slack notification whenever a deal is created in
HubSpot. It is designed to make the **build → test → deploy** path visible before adding OAuth,
database storage, or a HubSpot UI.

## How it fits together

1. HubSpot sends a deal-creation webhook to `POST /webhooks/hubspot`.
2. The service verifies HubSpot's v3 signature using the app client secret.
3. It reads the deal through the HubSpot API.
4. It posts the deal name, amount, and stage through a Slack incoming webhook.

The development and production environments use the same code but different HubSpot apps,
HubSpot accounts, service URLs, and Slack incoming webhook URLs. That separation is important:
a sandbox test should never post into the production Slack channel.

## 1. Run and test locally

Requirements: Node.js 22+ and the HubSpot CLI 8.4+.

```bash
cp .env.example .env.development
npm install
npm run dev
```

Edit `.env.development` before starting. The `cp` command copies the safe template to a local
file; `.gitignore` prevents that secret-bearing file from being committed.

Check the server:

```bash
curl http://localhost:3000/health
```

Send a synthetic notification to the development Slack channel:

```bash
curl -X POST http://localhost:3000/test/slack
```

`-X POST` tells `curl` to use HTTP POST. This test bypasses HubSpot but exercises the actual Slack
webhook. Disable it in production with `ENABLE_TEST_ENDPOINT=false`.

Run the automated checks:

```bash
npm run check
```

## 2. Deploy the Node service

The included `Dockerfile` works with any container host. Create two services from the same image:

- **Development:** deploy from `develop`; use the development values and a test Slack channel.
- **Production:** deploy from `main`; use production values and the production Slack channel.

Set every variable shown in `.env.example` in the host's secret/environment settings. Do not copy
real secret values into GitHub or the Docker image. Confirm `/health` works on each public HTTPS URL.

## 3. Build and deploy the HubSpot projects

Authenticate the HubSpot CLI once for each account:

```bash
hs account auth
```

Use a developer test account for development and a standard account for production. Create a
separate `.env.production` based on `.env.example`, with its own `PUBLIC_BASE_URL`, secrets, and
`HUBSPOT_ACCOUNT`.

Preview the generated, non-secret HubSpot configuration:

```bash
npm run build:hubspot:dev
npm run build:hubspot:prod
```

The output goes into ignored `.hubspot-build/development` and `.hubspot-build/production`
directories. Each gets a stable, environment-specific project name and component UID.

Upload the development app first:

```bash
npm run deploy:hubspot:dev
```

In HubSpot, install that app into the developer test account. Open the project's app **Auth** page,
copy its static access token and client secret into the deployed development service, then restart
the service. Create a test deal and confirm the test Slack channel receives it.

After the development path works, repeat with production:

```bash
npm run deploy:hubspot:prod
```

Install the production app into the standard account and set the production service's own access
token, client secret, and Slack webhook URL.

## Continuous integration

`.github/workflows/ci.yml` runs on pull requests and pushes to `main` or `develop`. It installs from
the lockfile, syntax-checks the JavaScript, runs the tests, and proves the Docker image builds.

This initial CI intentionally does not deploy. Deployment needs a hosting choice and credentials;
once the two manual deployments work, the next small step is to connect your host's deploy hooks to
GitHub environments named `development` and `production`.

## Intentional starter limitations

- Webhook delivery is processed synchronously. A production-scale version should acknowledge
  quickly and use a durable queue.
- HubSpot may retry events, so a production-scale version should persist event IDs for deduplication.
- Static authentication is suitable for this two-account learning setup. A distributable integration
  installed by customers needs HubSpot OAuth and Slack OAuth.

HubSpot project configuration follows developer platform `2026.03`. The webhook target must be a
public HTTPS URL; use a tunnel while testing a local server.
