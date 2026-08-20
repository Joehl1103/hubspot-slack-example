import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";

const directories = ["src", "scripts", "test"];
const files = directories.flatMap((directory) =>
  fs.readdirSync(directory)
    .filter((file) => file.endsWith(".js") || file.endsWith(".mjs"))
    .map((file) => path.join(directory, file)));

for (const file of files) {
  const result = spawnSync(process.execPath, ["--check", file], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log(`Syntax checked ${files.length} JavaScript files`);
