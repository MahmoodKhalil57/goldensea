// `bun install` for Claude cloud sessions.
//
// Bun downloads `github:` / `git+https://github.com/...` dependencies as tarballs from the GitHub
// API, and a cloud session's GitHub proxy refuses API calls for repositories not attached to the
// session (403), even public ones. Plain git reads of public repositories do work. So this script
// serves the tarball endpoint locally from git clones and points bun at it with GITHUB_API_URL.
//
// The lockfile is restored afterwards: bun records integrity hashes of these locally built
// tarballs, which would not match GitHub's own and must never be committed.
//
// Usage: bun .claude/issue-agent/install.ts [bun install args...]
import { mkdtempSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const cache = mkdtempSync(join(tmpdir(), "gh-tarballs-"));

function git(args: string[], cwd?: string): string {
  const r = Bun.spawnSync(["git", ...args], { cwd, stderr: "pipe", env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
  if (r.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr.toString().trim()}`);
  return r.stdout.toString().trim();
}

// One bare clone per repository, shared by every ref asked of it.
const clones = new Map<string, Promise<string>>();
function clone(owner: string, repo: string): Promise<string> {
  const key = `${owner}/${repo}`.toLowerCase();
  if (!clones.has(key))
    clones.set(key, (async () => {
      const dir = join(cache, `${owner}-${repo}.git`);
      if (!existsSync(dir)) git(["clone", "--quiet", "--bare", `https://github.com/${owner}/${repo}.git`, dir]);
      return dir;
    })());
  return clones.get(key)!;
}

const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  async fetch(req) {
    const m = new URL(req.url).pathname.match(/^\/repos\/([\w.-]+)\/([\w.-]+)\/tarball\/(.+)$/);
    if (!m) {
      console.error(`install.ts: unsupported GitHub API request ${req.url}`);
      return new Response("not served by install.ts", { status: 404 });
    }
    const [, owner, repo, ref] = m;
    try {
      const dir = await clone(owner, repo);
      const sha = git(["rev-parse", "--verify", `${decodeURIComponent(ref)}^{commit}`], dir);
      const tar = Bun.spawnSync(
        ["git", "archive", "--format=tar.gz", `--prefix=${owner}-${repo}-${sha.slice(0, 7)}/`, sha],
        { cwd: dir, stderr: "pipe" },
      );
      if (tar.exitCode !== 0) throw new Error(tar.stderr.toString());
      return new Response(tar.stdout, { headers: { "content-type": "application/x-gzip" } });
    } catch (e) {
      console.error(`install.ts: ${owner}/${repo}@${ref}: ${(e as Error).message}`);
      return new Response(String(e), { status: 502 });
    }
  },
});

const lockfile = existsSync("bun.lock") ? readFileSync("bun.lock") : undefined;
const install = Bun.spawn(["bun", "install", ...process.argv.slice(2)], {
  stdio: ["inherit", "inherit", "inherit"],
  env: { ...process.env, GITHUB_API_URL: `http://127.0.0.1:${server.port}` },
});
const code = await install.exited;
server.stop(true);
if (lockfile) writeFileSync("bun.lock", lockfile);
process.exit(code);
