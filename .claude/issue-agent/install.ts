// `bun install` for Claude cloud sessions. Run from the repository root:
//   node .claude/issue-agent/install.ts [bun install args...]
//
// 1. Bun downloads `github:` dependencies as tarballs from the GitHub API, and a cloud session's
//    GitHub proxy refuses API calls for repositories not attached to the session (403), even
//    public ones. Plain git reads of public repositories work, so this serves the tarball
//    endpoint locally from git clones and points bun at it with GITHUB_API_URL.
// 2. bun.lock is restored afterwards: bun records integrity hashes of these locally built
//    tarballs, which would not match GitHub's own and must never be committed.
// 3. The GitHub dependencies ship TypeScript that the Vite config imports, and Node refuses to
//    strip types under node_modules. Locally they are linked sibling folders; here they are moved
//    next to the repository and symlinked back, the same layout.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

const root = resolve(process.cwd()); // run from the repository root
const cache = mkdtempSync(join(tmpdir(), "gh-tarballs-"));

function git(args: string[], cwd?: string): Buffer {
  const r = spawnSync("git", args, { cwd, maxBuffer: 1 << 30, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr.toString().trim()}`);
  return r.stdout;
}

function bareClone(owner: string, repo: string): string {
  const dir = join(cache, `${owner}-${repo}.git`);
  if (!existsSync(dir)) git(["clone", "--quiet", "--bare", `https://github.com/${owner}/${repo}.git`, dir]);
  return dir;
}

const server = createServer((req, res) => {
  const m = /^\/repos\/([\w.-]+)\/([\w.-]+)\/tarball\/(.+)$/.exec(req.url ?? "");
  if (!m) {
    console.error(`install.ts: unsupported GitHub API request ${req.url}`);
    res.writeHead(404).end();
    return;
  }
  const [, owner, repo, ref] = m;
  try {
    const dir = bareClone(owner, repo);
    const sha = git(["rev-parse", "--verify", `${decodeURIComponent(ref)}^{commit}`], dir)
      .toString()
      .trim();
    const prefix = `--prefix=${owner}-${repo}-${sha.slice(0, 7)}/`;
    const tar = git(["archive", "--format=tar.gz", prefix, sha], dir);
    res.writeHead(200, { "content-type": "application/x-gzip" }).end(tar);
  } catch (error) {
    console.error(`install.ts: ${owner}/${repo}@${ref}: ${(error as Error).message}`);
    res.writeHead(502).end(String(error));
  }
});
await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
const { port } = server.address() as AddressInfo;

const lockPath = join(root, "bun.lock");
const lockfile = existsSync(lockPath) ? readFileSync(lockPath) : undefined;
const install = spawn("bun", ["install", ...process.argv.slice(2)], {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, GITHUB_API_URL: `http://127.0.0.1:${port}` },
});
const code = await new Promise<number>((done) => install.on("exit", (c) => done(c ?? 1)));
server.close();
if (lockfile) writeFileSync(lockPath, lockfile);

if (code === 0 && lockfile) {
  // Lockfile entries look like: "name": ["name@github:owner/repo#sha", ...
  const names = [...lockfile.toString().matchAll(/^\s+"([^"]+)": \["\1@github:/gm)].map((m) => m[1]);
  const deps = join(dirname(root), `${basename(root)}-deps`);
  mkdirSync(deps, { recursive: true });
  rmSync(join(deps, "node_modules"), { force: true });
  symlinkSync(join(root, "node_modules"), join(deps, "node_modules"));
  for (const name of names) {
    const link = join(root, "node_modules", name);
    const target = join(deps, name);
    if (lstatSync(link).isSymbolicLink()) continue; // already moved by an earlier run
    rmSync(target, { recursive: true, force: true });
    mkdirSync(dirname(target), { recursive: true });
    renameSync(link, target);
    symlinkSync(target, link);
    // Linked siblings have their own node_modules, and some configs point into it directly
    // (test-runner aliases quickpickle there); give them the repository's.
    rmSync(join(target, "node_modules"), { recursive: true, force: true });
    symlinkSync(join(root, "node_modules"), join(target, "node_modules"));
  }
  if (names.length) console.log(`install.ts: moved ${names.join(", ")} to ${deps}`);
  // Linked siblings also keep their generated files current (the design system's compiled
  // messages); a fresh tarball has only what was committed, so regenerate them.
  for (const name of names) {
    const dir = join(deps, name);
    const scripts = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).scripts ?? {};
    if (!scripts.i18n) continue;
    const r = spawnSync("bun", ["run", "i18n"], { cwd: dir, stdio: "inherit" });
    if (r.status !== 0) process.exit(r.status ?? 1);
  }
}
process.exit(code);
