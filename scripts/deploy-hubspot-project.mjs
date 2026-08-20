import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const environment = process.argv[2];
const account = process.env.HUBSPOT_ACCOUNT;
if (!account) throw new Error("HUBSPOT_ACCOUNT is required for deployment");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const build = spawnSync(process.execPath, [
  path.join(root, "scripts", "build-hubspot-project.mjs"),
  environment,
], { stdio: "inherit", env: process.env });

if (build.status !== 0) process.exit(build.status ?? 1);

const projectDir = path.join(root, ".hubspot-build", environment);
const upload = spawnSync("hs", ["project", "upload", "--account", account], {
  cwd: projectDir,
  stdio: "inherit",
});
process.exit(upload.status ?? 1);
