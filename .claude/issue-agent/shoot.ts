// Screenshots of the mock app for PR evidence, from a deployed preview or a local `bun run mock:dev`:
//
//   node .claude/issue-agent/shoot.ts --url https://<owner>.github.io/<repo>/previews/pr-24/ \
//     --out /tmp/evidence/after \
//     [--lang en|ar] [--width 1280] [--height 800] [--video] \
//     [--click "Commercial" ...] [--mark "Next port" --mark "ETA" ...] [--zoom] name=/path [name=/path ...]
//
// Paths are relative to --url, so a preview's sub-path is kept. It first loads index.html and waits
// for the app's service worker, which serves deep links in a preview (Pages itself 404s them).
// Logs in as the demo user, then saves <out>/<name>.png (full page, 2x) for each path. With --video
// it also records the whole visit as <out>/session.webm. For a flow (clicks, typing), import
// `open`, `login` and `highlight` from this file in your own script instead.
//
// --mark draws a numbered outline around each thing a reviewer should look at: the field (label
// and input) whose text matches, or a Playwright selector (css=..., text=..., role=...). Marks
// that aren't on the page are skipped with a warning, so before and after can share a command.
// --zoom also saves <out>/<name>-zoom.png, a close-up of the marked area. --click opens a tab or
// presses a button by its visible name (or a Playwright selector) on each page before marking.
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
    deviceScaleFactor: 2, // crisp text, also in zoomed close-ups
    timezoneId: "Etc/UTC",
    ...(options.videoDir ? { recordVideo: { dir: options.videoDir } } : {}),
  });
  if (options.lang) await context.addInitScript((l) => localStorage.setItem("ui-language", l), options.lang);
  return context.newPage();
}

/** `path` under the app at `url`, keeping its sub-path (e.g. /goldensea/previews/pr-24/). */
export function at(url: string, path: string): string {
  return new URL(path.replace(/^\//, ""), url.endsWith("/") ? url : `${url}/`).href;
}

/** Load the app once and wait (up to 10 s) for its service worker to take over the page. */
export async function warmUp(page: Page, url: string): Promise<void> {
  await page.goto(at(url, "index.html"), { waitUntil: "networkidle" });
  // Poll from here: the app may reload itself (a language switch, the worker taking over), and
  // a reload would cut a wait inside the page short.
  for (let i = 0; i < 40; i++) {
    const ready = await page
      .evaluate(() => !("serviceWorker" in navigator) || !!navigator.serviceWorker.controller)
      .catch(() => false);
    if (ready) break;
    await page.waitForTimeout(250);
  }
  await page.waitForLoadState("networkidle");
}

/** Sign in as the prefilled demo user; the demo accepts any 6-digit code. */
export async function login(page: Page, url: string): Promise<void> {
  await warmUp(page, url);
  await page.goto(at(url, "login"), { waitUntil: "networkidle" });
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

type Box = { x: number; y: number; width: number; height: number };

/**
 * Outline each mark on the page with a numbered badge, and return the area they cover (for a
 * close-up), or undefined when none was found. A mark is text (the field around it is outlined)
 * or a Playwright selector (css=, text=, role=, xpath=).
 */
export async function highlight(page: Page, marks: string[], color = "#ff2d55"): Promise<Box | undefined> {
  // Each mark keeps its number from its place in `marks`, so a mark missing from the page (a new
  // field, in the "before" shot) doesn't renumber the others: ② is the same thing in both shots.
  const found = [];
  const numbers: number[] = [];
  for (const [i, mark] of marks.entries()) {
    const locator = /^(css|text|role|xpath)=/.test(mark)
      ? page.locator(mark).first()
      : page.getByText(mark, { exact: false }).first();
    if ((await locator.count()) === 0) console.warn(`shoot.ts: mark not on this page: ${mark}`);
    else {
      found.push(locator);
      numbers.push(i + 1);
    }
  }
  if (found.length === 0) return undefined;
  // Grow each match to its field: the nearest ancestor holding a control, through shadow roots,
  // without growing past a field-sized box.
  const fields = [];
  for (const locator of found)
    fields.push(
      await locator.evaluateHandle((el) => {
        const controls = "input,select,textarea,[role=combobox],[role=listbox],[role=switch],[contenteditable]";
        const up = (n: Element) => n.parentElement ?? ((n.getRootNode() as ShadowRoot).host || null);
        const hasControl = (n: Element) => !!(n.querySelector(controls) ?? n.shadowRoot?.querySelector(controls));
        let best: Element = el;
        for (let n: Element | null = el, i = 0; n && i < 8; n = up(n), i++) {
          const r = n.getBoundingClientRect();
          if (r.width > innerWidth * 0.7 || r.height > innerHeight * 0.5) break;
          best = n;
          if (hasControl(n)) break;
        }
        return best;
      }),
    );
  // Centre the first field (the app scrolls inside a panel), instantly, then let it settle so
  // the shot isn't taken mid-scroll.
  await fields[0]!.evaluate((el) => el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" }));
  await page.waitForTimeout(700);
  const boxes: Box[] = [];
  for (const field of fields)
    boxes.push(
      await field.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      }),
    );
  await page.evaluate(
    ({ boxes, numbers, color }) => {
      const layer = document.createElement("div");
      layer.id = "shoot-marks";
      layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483647";
      boxes.forEach((b, i) => {
        const pad = 6;
        const ring = document.createElement("div");
        ring.style.cssText = `position:fixed;left:${b.x - pad}px;top:${b.y - pad}px;width:${b.width + 2 * pad}px;height:${b.height + 2 * pad}px;border:3px solid ${color};border-radius:10px;box-shadow:0 0 0 4px ${color}33`;
        const badge = document.createElement("div");
        badge.textContent = String(numbers[i]);
        badge.style.cssText = `position:fixed;left:${b.x - pad - 12}px;top:${b.y - pad - 12}px;width:24px;height:24px;border-radius:50%;background:${color};color:#fff;font:700 14px/24px system-ui,sans-serif;text-align:center;box-shadow:0 1px 3px #0006`;
        layer.append(ring, badge);
      });
      document.body.append(layer);
    },
    { boxes, numbers, color },
  );
  const viewport = page.viewportSize() ?? { width: 1280, height: 800 };
  const pad = 48;
  const x = Math.max(0, Math.min(...boxes.map((b) => b.x)) - pad);
  const y = Math.max(0, Math.min(...boxes.map((b) => b.y)) - pad);
  const right = Math.min(viewport.width, Math.max(...boxes.map((b) => b.x + b.width)) + pad);
  const bottom = Math.min(viewport.height, Math.max(...boxes.map((b) => b.y + b.height)) + pad);
  return { x, y, width: right - x, height: bottom - y };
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
      mark: { type: "string", multiple: true, default: [] },
      zoom: { type: "boolean", default: false },
      click: { type: "string", multiple: true, default: [] },
    },
  });
  if (!values.out || positionals.length === 0) {
    console.error(
      "usage: shoot.ts --url URL --out DIR [--lang ar] [--video] [--click TAB] [--mark TEXT] [--zoom] name=/path ...",
    );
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
    await page.goto(at(values.url, path), { waitUntil: "networkidle" });
    await page.waitForTimeout(800); // let lit components settle
    for (const target of values.click) {
      // A tab or button by its visible name, or a Playwright selector.
      const locator = /^(css|text|role|xpath)=/.test(target)
        ? page.locator(target).first()
        : page
            .getByRole("tab", { name: target })
            .or(page.getByRole("button", { name: target }))
            .first();
      await locator.click({ timeout: 5000 });
      await page.waitForTimeout(600);
    }
    const area = values.mark.length ? await highlight(page, values.mark) : undefined;
    await page.screenshot({ path: join(out, `${name}.png`), fullPage: true });
    console.log(join(out, `${name}.png`));
    if (values.zoom && area) {
      await page.screenshot({ path: join(out, `${name}-zoom.png`), clip: area });
      console.log(join(out, `${name}-zoom.png`));
    }
  }
  await page.context().close();
  await browser.close();
  if (values.video) {
    const webm = readdirSync(out).find((f) => f.endsWith(".webm") && f !== "session.webm");
    if (webm) renameSync(join(out, webm), join(out, "session.webm"));
    console.log(join(out, "session.webm"));
  }
}
