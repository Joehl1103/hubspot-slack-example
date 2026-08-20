import http from "node:http";
import { createRequestHandler } from "./app.js";
import { loadConfig } from "./config.js";

const config = loadConfig();
const server = http.createServer(createRequestHandler(config));

server.listen(config.port, () => {
  console.log(`HubSpot → Slack service listening on port ${config.port} (${config.appEnv})`);
});
