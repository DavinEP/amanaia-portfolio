import fs from "node:fs";

const text = fs.readFileSync("docker-compose.yml", "utf8");
const bans = [
  [/^\s*ports\s*:/m, "ports:"],
  [/^\s*container_name\s*:/m, "container_name:"],
  [/privileged:\s*true/, "privileged: true"],
  [/network_mode:\s*["']?host/, "network_mode: host"],
];

const hits = bans.filter(([re]) => re.test(text)).map(([, label]) => label);
if (hits.length) {
  console.error(`Compose guardrail failed: ${hits.join(", ")}`);
  process.exit(1);
}
console.log("compose guardrails ok");
