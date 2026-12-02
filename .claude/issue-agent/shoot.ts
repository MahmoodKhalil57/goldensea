// Screenshots of the mock app for PR evidence. Start the app first (`bun run mock:dev`), then:
//
//   node .claude/issue-agent/shoot.ts --url http://localhost:5173 --out /tmp/evidence/after \
//     [--lang en|ar] [--width 1280] [--height 800] [--video] name=/path [name=/path ...]
//
// Logs in as the demo user, then saves <out>/<name>.png (full page) for each path. With --video
// it also records the whole visit as <out>/session.webm. For a flow (clicks, typing), import
// `open` and `login` from this file in your own script instead.
import { mkdirSync, readdirSync, renameSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { chromium, type Browser, type Page } from "playwright";

export async function open(
  browser: Browser,
  options: { lang?: string; width?: number; height?: number; videoDir?: string } = {},
): Promise<Page> {
  const context = await browser.newContext({
    viewport: { width: options.width ?? 1280, height: options.height ?? 800 },
    timezoneId: "Etc/UTC",
    ...(options.videoDir ? { recordVideo: { dir: options.videoDir } } : {}),
  });
  if (options.lang) await context.addInitScript((l) => localStorage.setItem("ui-language", l), options.lang);
  return context.newPage();
}

/** Sign in as the prefilled demo user; the demo accepts any 6-digit code. */
export async function login(page: Page, url: string): Promise<void> {
  await page.goto(new URL("/login", url).href, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /continue|متابعة/i }).click();
  await page.waitForTimeout(500);
  await page.keyboard.type("123456");
  await page
    .getByRole("button", { name: /verify/i })
    .click({ timeout: 2000 })
    .catch(() => {}); // typing the sixth digit usually submits on its own
  await page.waitForURL((u) => !u.pathname.endsWith("/login"), { timeout: 15000 });
  await page.waitForLoadState("networkidle");
}

if (import.meta.main ?? process.argv[1]?.endsWith("shoot.ts")) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      url: { type: "string", default: "http://localhost:5173" },
      out: { type: "string" },
      lang: { type: "string" },
      width: { type: "string" },
      height: { type: "string" },
      video: { type: "boolean", default: false },
    },
  });
  if (!values.out || positionals.length === 0) {
    console.error("usage: shoot.ts --url URL --out DIR [--lang ar] [--video] name=/path ...");
    process.exit(2);
  }
  const out = values.out;
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await open(browser, {
    lang: values.lang,
    width: values.width ? Number(values.width) : undefined,
    height: values.height ? Number(values.height) : undefined,
    videoDir: values.video ? out : undefined,
  });
  await login(page, values.url);
  for (const shot of positionals) {
    const [name, path] = shot.split("=", 2);
    if (!name || !path) throw new Error(`expected name=/path, got ${shot}`);
    await page.goto(new URL(path, values.url).href, { waitUntil: "networkidle" });
    await page.waitForTimeout(800); // let lit components settle
    await page.screenshot({ path: join(out, `${name}.png`), fullPage: true });
    console.log(join(out, `${name}.png`));
  }
  await page.context().close();
  await browser.close();
  if (values.video) {
    const webm = readdirSync(out).find((f) => f.endsWith(".webm") && f !== "session.webm");
    if (webm) renameSync(join(out, webm), join(out, "session.webm"));
    console.log(join(out, "session.webm"));
  }
}
