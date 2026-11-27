import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadEnv } from "vite-plus";
import { seedSql } from "cf-runner/seed";
import { seedsFromDir } from "mock-runner/node";

const root = import.meta.dirname;
const at = process.argv.indexOf("--mode");
const mode = at > 0 ? (process.argv[at + 1] ?? "cf.local") : "cf.local";
Object.assign(process.env, loadEnv(mode, root, ""));
const D1_TARGET = process.env.D1_TARGET === "remote" ? "remote" : "local";
const reset = process.argv.includes("--reset");
const { default: config } = await import("./src/config.ts");

const file = path.join(root, ".wrangler", "seed.sql");
mkdirSync(path.dirname(file), { recursive: true });
writeFileSync(file, await seedSql(config, seedsFromDir(path.join(root, "src/seed")), { reset }));
const run = spawnSync("wrangler", ["d1", "execute", "golden-sea", `--${D1_TARGET}`, "--file", file, "--yes"], {
  cwd: root,
  stdio: "inherit",
  shell: true,
});
process.exit(run.status ?? 1);
