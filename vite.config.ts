import { defineProject } from "saastemlycrm-design-system/project";
import mockBackend from "mock-runner/vite";
import { cfBackend } from "cf-runner/vite";
import { testRunner } from "test-runner/vite";
import { impactCoverage } from "test-runner/impact";
import { playwright } from "vite-plus/test/browser-playwright";

export default defineProject({
  root: import.meta.dirname,
  // PREVIEW_BASE builds a PR preview into a subfolder (.claude/issue-agent/preview.sh).
  base: process.env.PREVIEW_BASE || "/goldensea/",
  properNouns: ["Golden Sea"],
  apps: { "cf.local": "dist", "cf.remote": "dist" },
  backend: ({ mode, banner }) => (mode.startsWith("cf.") ? [cfBackend()] : mockBackend({ banner })),
  clients: ({ mode }) => [mode.startsWith("cf.") ? "cf-runner/client" : "mock-runner/client"],
  test: { projects: testRunner({ playwright }), coverage: impactCoverage() },
});
