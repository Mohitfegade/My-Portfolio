import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const OVERFLOW_WIDTHS = [360, 390, 768, 1024, 1366, 1440, 1920, 2560];
const PROJECT_SLUGS = ["precious", "gst-saathi", "snake-game"];

async function waitForPageReady(page: Page) {
  await page.waitForLoadState("domcontentloaded");
  await page.waitForLoadState("networkidle").catch(() => {
    // Some pages keep background media/analytics connections open.
  });
  await page.evaluate(async () => {
    if ("fonts" in document) {
      await document.fonts.ready;
    }
  });
  await page.waitForTimeout(300);
}

test.describe("Site Quality Pass (E2E)", () => {
  test("smoke: home sections render, nav/hash links work, routes respond correctly", async ({
    page,
    request,
  }) => {
    const homeRes = await page.goto("/");
    expect(homeRes?.status(), "GET / status").toBe(200);
    await waitForPageReady(page);

    // Core landmarks & sections
    await expect(page.locator("header, nav").first()).toBeVisible();
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.locator("footer").first()).toBeAttached();

    // Check internal hash links in nav point to existing IDs
    const hashHrefs = await page.evaluate(() => {
      const anchors = Array.from(
        document.querySelectorAll('nav a[href^="#"], header a[href^="#"]'),
      );
      return Array.from(
        new Set(
          anchors
            .map((a) => a.getAttribute("href") || "")
            .filter((href) => href.length > 1),
        ),
      );
    });
    expect(hashHrefs.length, "Expected at least one nav hash link").toBeGreaterThan(0);

    const missingTargets: string[] = [];
    for (const href of hashHrefs) {
      const id = href.slice(1);
      const exists = await page.evaluate((targetId) => {
        return Boolean(document.getElementById(targetId));
      }, id);
      if (!exists) missingTargets.push(href);
    }
    expect(
      missingTargets,
      `Nav hash links missing target element IDs: ${missingTargets.join(", ")}`,
    ).toEqual([]);

    // Project detail routes return 200
    for (const slug of PROJECT_SLUGS) {
      const res = await request.get(`/projects/${slug}`);
      expect(res.status(), `GET /projects/${slug} status`).toBe(200);
    }

    // Privacy route returns 200
    const privacyRes = await request.get("/privacy");
    expect(privacyRes.status(), "GET /privacy status").toBe(200);

    // Unknown route returns 404
    const notFoundRes = await request.get("/this-route-does-not-exist-404");
    expect(notFoundRes.status(), "GET unknown route status").toBe(404);

    // /dev/projects-lab must return 404 in production
    const isProdCheck = Boolean(process.env.CI) || process.env.PROD_CHECK === "1";
    test.info().annotations.push({
      type: "dev-route-check",
      description: isProdCheck
        ? "Asserting /dev/projects-lab returns 404 (CI/PROD_CHECK=1)"
        : "Skipped /dev/projects-lab assertion (set CI=1 or PROD_CHECK=1)",
    });
    if (isProdCheck) {
      const devRes = await request.get("/dev/projects-lab");
      expect(
        devRes.status(),
        "GET /dev/projects-lab status in production",
      ).toBe(404);
    }
  });

  test("layout: no horizontal overflow across 8 responsive widths", async ({
    page,
  }) => {
    await page.goto("/");
    await waitForPageReady(page);

    const overflows: Array<{ width: number; scrollWidth: number; clientWidth: number }> = [];
    for (const width of OVERFLOW_WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(150);
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      if (metrics.scrollWidth > metrics.clientWidth + 1) {
        overflows.push({ width, ...metrics });
      }
    }

    expect(
      overflows,
      `Horizontal overflow detected: ${JSON.stringify(overflows)}`,
    ).toEqual([]);
  });

  test("performance: CLS <= 0.05 on home page", async ({ page }) => {
    await page.addInitScript(() => {
      const state = { cls: 0, entries: [] as Array<{ value: number; startTime: number }> };
      (window as unknown as { __clsState: typeof state }).__clsState = state;
      try {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const shift = entry as PerformanceEntry & {
              value?: number;
              hadRecentInput?: boolean;
            };
            if (!shift.hadRecentInput && typeof shift.value === "number") {
              state.cls += shift.value;
              state.entries.push({ value: shift.value, startTime: shift.startTime });
            }
          }
        });
        observer.observe({ type: "layout-shift", buffered: true });
      } catch {
        // Ignore if layout-shift observer is unavailable.
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await waitForPageReady(page);

    // Scroll gently to trigger lazy sections and observe any shifts
    await page.evaluate(async () => {
      const step = Math.max(400, window.innerHeight * 0.8);
      for (let y = 0; y <= document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 80));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(300);

    const clsState = await page.evaluate(
      () =>
        (
          window as unknown as {
            __clsState?: { cls: number; entries: Array<{ value: number; startTime: number }> };
          }
        ).__clsState ?? { cls: 0, entries: [] },
    );

    test.info().annotations.push({
      type: "cls",
      description: `CLS=${clsState.cls.toFixed(4)} (${clsState.entries.length} shifts)`,
    });

    expect(
      clsState.cls,
      `CLS ${clsState.cls.toFixed(4)} exceeded 0.05 (entries: ${JSON.stringify(clsState.entries)})`,
    ).toBeLessThanOrEqual(0.05);
  });

  test("a11y: zero serious or critical axe violations on home, project detail, and 404", async ({
    page,
  }) => {
    const routes = [
      { path: "/", name: "home" },
      { path: "/projects/precious", name: "project-precious" },
      { path: "/this-route-does-not-exist-404", name: "404" },
    ];

    const summary: Array<{ route: string; id: string; impact: string; nodes: number }> = [];

    for (const route of routes) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route.path);
      await waitForPageReady(page);

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();

      const severe = results.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );

      for (const v of severe) {
        summary.push({
          route: route.path,
          id: v.id,
          impact: v.impact || "unknown",
          nodes: v.nodes.length,
        });
      }
    }

    expect(
      summary,
      `Serious/critical axe violations found: ${JSON.stringify(summary, null, 2)}`,
    ).toEqual([]);
  });

  test("console & network: zero console errors or failed/404 resource requests on home", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const failedResponses: Array<{ status: number; url: string; resourceType: string }> = [];
    const failedRequests: Array<{ url: string; failure: string; resourceType: string }> = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });

    page.on("response", (res) => {
      if (res.status() >= 400) {
        failedResponses.push({
          status: res.status(),
          url: res.url(),
          resourceType: res.request().resourceType(),
        });
      }
    });

    page.on("requestfailed", (req) => {
      failedRequests.push({
        url: req.url(),
        failure: req.failure()?.errorText || "unknown",
        resourceType: req.resourceType(),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await waitForPageReady(page);

    const report = {
      consoleErrors,
      failedResponses,
      failedRequests,
    };

    if (consoleErrors.length || failedResponses.length || failedRequests.length) {
      await test.info().attach("console-network-errors.json", {
        body: JSON.stringify(report, null, 2),
        contentType: "application/json",
      });
    }

    expect(
      failedResponses,
      `HTTP >= 400 responses on /: ${JSON.stringify(failedResponses, null, 2)}`,
    ).toEqual([]);
    expect(
      failedRequests,
      `Failed requests on /: ${JSON.stringify(failedRequests, null, 2)}`,
    ).toEqual([]);
    expect(
      consoleErrors,
      `Console errors on /: ${JSON.stringify(consoleErrors, null, 2)}`,
    ).toEqual([]);
  });
});
