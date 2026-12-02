// Screenshots of the mock app for PR evidence. Start the app first (`bun run mock:dev`), then:
//
//   node .claude/issue-agent/shoot.ts --url http://localhost:5173 --out /tmp/evidence/after \
//     [--lang en|ar] [--width 1280] [--height 800] [--video] \
//     [--mark "Next port" --mark "ETA" ...] [--zoom] name=/path [name=/path ...]
//
// Logs in as the demo user, then saves <out>/<name>.png (full page, 2x) for each path. With --video
// it also records the whole visit as <out>/session.webm. For a flow (clicks, typing), import
// `open`, `login` and `highlight` from this file in your own script instead.
//
// --mark draws a numbered outline around each thing a reviewer should look at: the field (label
// and input) whose text matches, or a Playwright selector (css=..., text=..., role=...). Marks
// that aren't on the page are skipped with a warning, so before and after can share a command.
// --zoom also saves <out>/<name>-zoom.png, a close-up of the marked area.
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

type Box = { x: number; y: number; width: number; height: number };

/**
 * Outline each mark on the page with a numbered badge, and return the area they cover (for a
 * close-up), or undefined when none was found. A mark is text (the field around it is outlined)
 * or a Playwright selector (css=, text=, role=, xpath=).
 */
export async function highlight(page: Page, marks: string[], color = "#ff2d55"): Promise<Box | undefined> {
  const found = [];
  for (const mark of marks) {
    const locator = /^(css|text|role|xpath)=/.test(mark)
      ? page.locator(mark).first()
      : page.getByText(mark, { exact: false }).first();
    if ((await locator.count()) === 0) console.warn(`shoot.ts: mark not on this page: ${mark}`);
    else found.push(locator);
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
    ({ boxes, color }) => {
      const layer = document.createElement("div");
      layer.id = "shoot-marks";
      layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483647";
      boxes.forEach((b, i) => {
        const pad = 6;
        const ring = document.createElement("div");
        ring.style.cssText = `position:fixed;left:${b.x - pad}px;top:${b.y - pad}px;width:${b.width + 2 * pad}px;height:${b.height + 2 * pad}px;border:3px solid ${color};border-radius:10px;box-shadow:0 0 0 4px ${color}33`;
        const badge = document.createElement("div");
        badge.textContent = String(i + 1);
        badge.style.cssText = `position:fixed;left:${b.x - pad - 12}px;top:${b.y - pad - 12}px;width:24px;height:24px;border-radius:50%;background:${color};color:#fff;font:700 14px/24px system-ui,sans-serif;text-align:center;box-shadow:0 1px 3px #0006`;
        layer.append(ring, badge);
      });
      document.body.append(layer);
    },
    { boxes, color },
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
