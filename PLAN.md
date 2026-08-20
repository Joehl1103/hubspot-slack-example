# HubSpot → Slack starter plan

1. Build a dependency-free Node.js webhook service with health and local test endpoints.
2. Verify HubSpot webhook signatures, fetch created deal details, and notify Slack.
3. Generate separate HubSpot project artifacts for development and production.
4. Add automated tests, Docker packaging, CI, and a concise deployment guide.

This is intentionally a learning scaffold. Durable queues, persistent webhook deduplication,
OAuth, and multi-customer installation are deferred until the basic build/test/deploy loop works.
