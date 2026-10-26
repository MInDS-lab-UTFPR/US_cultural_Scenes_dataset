import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
const testTile = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGN49+HlfwAJXgPHxHvuMwAAAABJRU5ErkJggg==",
  "base64",
);
// Intercept all provider tiles: automated checks do not fetch community-hosted basemaps.
test.beforeEach(async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: testTile }),
  );
});
test("real nationwide map, synchronized controls, details, and desktop layout", async ({
  page,
}, testInfo) => {
  const errors: string[] = [],
    external: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (
      url.protocol.startsWith("http") &&
      !url.hostname.match(/^(localhost|127\.0\.0\.1|tile\.openstreetmap\.org)$/)
    )
      external.push(r.url());
  });
  const start = Date.now();
  await page.goto("/");
  const webglAvailable = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!context;
  });
  test.skip(
    !webglAvailable,
    "This browser environment cannot create WebGL2; verify the map on a GPU-enabled desktop.",
  );
  await expect(page.locator(".status")).toHaveText("", { timeout: 60000 });
  await expect(page.locator('.map-canvas[data-ready="true"]')).toHaveCount(3, {
    timeout: 60000,
  });
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Neighborliness", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "2021", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  console.log(
    `${testInfo.project.name} load/control readiness: ${Date.now() - start}ms`,
  );
  // Give the workers time to paint real geographic features.
  await page.waitForTimeout(3000);
  await page.screenshot({
    path: `test-results/${testInfo.project.name}-1440.png`,
  });
  for (const family of [
    "Glamour",
    "Neighborliness",
    "Transgression",
    "Formality",
    "Exhibitionism",
    "Locality",
    "Ethnicity",
    "State",
    "Corporateness",
    "Rationality",
    "Tradition",
    "Self-Expression",
    "Charisma",
    "Egalitarian",
    "Utilitarian",
  ]) {
    await page.getByRole("button", { name: family, exact: true }).click();
    await expect(page.locator(".legend-heading strong")).toHaveText(family);
  }
  for (const year of [2015, 2016, 2017, 2018, 2019, 2020, 2021]) {
    await page.getByRole("button", { name: String(year), exact: true }).click();
    await expect(page.locator(".status")).toHaveText("", { timeout: 60000 });
    await expect(page.locator(".map-caption")).toContainText(`${year} · `);
    const expectedCount = Object.keys(
      JSON.parse(
        readFileSync(
          new URL(`../public/data/${year}.json`, import.meta.url),
          "utf8",
        ),
      ),
    ).length;
    await expect(page.locator(".map-caption")).toContainText(
      `${expectedCount.toLocaleString("en-US")} ZIP AREAS`,
    );
  }
  await expect(page.locator(".status")).toHaveText("", { timeout: 60000 });
  await expect(page.locator(".map-caption")).toContainText("2021");
  // Find an actual populated polygon by moving over the unobstructed map.
  let found = false;
  for (const [x, y] of [
    [850, 420],
    [900, 440],
    [1000, 400],
    [1050, 450],
    [750, 450],
    [950, 500],
    [700, 350],
  ]) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(150);
    if (await page.locator(".tooltip").count()) {
      await page.mouse.click(x, y);
      found = true;
      break;
    }
  }
  expect(found, "hover should find a real ZCTA").toBe(true);
  await expect(
    page.getByRole("region", { name: "Selected area" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "2015", exact: true }).click();
  await expect(page.locator(".selection-card .eyebrow")).toContainText("2015");
  await page.keyboard.press("Escape");
  await expect(page.locator(".selection-card")).toHaveCount(0);
  const [research] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("link", { name: /About the research/ }).click(),
  ]);
  await expect(research).toHaveURL(/about\.html$/);
  await expect(research.getByRole("heading", { level: 1 })).toContainText(
    "Cultural Scenes Database",
  );
  await expect(
    research.getByRole("heading", { name: "How the database is built." }),
  ).toBeVisible();
  await research.close();
  for (const family of ["Theatricality", "Authenticity", "Legitimacy"]) {
    await expect(
      page.getByRole("group", { name: family }).getByRole("button"),
    ).toHaveCount(5);
  }
  await expect(
    page.getByRole("link", { name: "Cultural Scenes Database home" }),
  ).toBeVisible();
  expect(
    await page
      .locator(".wordmark")
      .evaluate((el) => getComputedStyle(el).borderWidth),
  ).toBe("0px");
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    "href",
    /favicon_scenes\.png$/,
  );
  await expect(
    page.locator('.map-main [data-basemap-ready="true"]'),
  ).toHaveCount(1);
  const timeline = page.getByRole("slider", { name: "Year timeline" });
  await timeline.focus();
  await timeline.press("ArrowUp");
  await expect(timeline).toHaveAttribute("aria-valuetext", "2015");
  await timeline.press("End");
  await timeline.press("ArrowUp");
  await expect(timeline).toHaveAttribute("aria-valuetext", "2020");
  await timeline.press("ArrowDown");
  await expect(timeline).toHaveAttribute("aria-valuetext", "2021");
  await expect(page.getByRole("button", { name: "Next year" })).toBeDisabled();
  await page.getByRole("button", { name: "Previous year" }).click();
  await expect(timeline).toHaveAttribute("aria-valuetext", "2020");
  await timeline.hover();
  await page.mouse.wheel(0, -80);
  await expect(timeline).toHaveAttribute("aria-valuetext", "2019");
  await timeline.press("Home");
  await expect(
    page.getByRole("button", { name: "Previous year" }),
  ).toBeDisabled();
  const track = await timeline.boundingBox();
  await page.mouse.move(track!.x + 6, track!.y + track!.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    track!.x + track!.width - 6,
    track!.y + track!.height / 2,
    { steps: 8 },
  );
  await page.mouse.up();
  await expect(timeline).toHaveAttribute("aria-valuetext", "2021");
  await expect(page.locator(".status")).toHaveText("", { timeout: 60000 });
  await expect(page.locator(".info-card .interpretation")).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(500);
  const card = await page.locator(".info-card").boundingBox(),
    legend = await page.locator(".legend").boundingBox();
  expect(card!.y + card!.height).toBeLessThanOrEqual(legend!.y);
  await page.screenshot({
    path: `test-results/${testInfo.project.name}-1280.png`,
  });
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});
test("missing assets show setup guidance and retry", async ({ page }) => {
  await page.route("**/manifest.json", (route) =>
    route.fulfill({ status: 404, body: "missing" }),
  );
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("preparation");
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
});

test("unsupported WebGL shows a useful fallback", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      type: string,
      ...args: unknown[]
    ) {
      if (type.includes("webgl")) return null;
      return original.apply(this, [type, ...args] as never);
    } as typeof original;
  });
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("requires WebGL", {
    timeout: 60000,
  });
});

test("research page loads directly and links back to the database", async ({
  page,
}) => {
  await page.goto("/about.html");
  await expect(page).toHaveTitle(
    "About the research — Cultural Scenes Database",
  );
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Cultural Scenes Database",
  );
  for (const id of [
    "overview",
    "dataset",
    "methodology",
    "citation",
    "contact",
  ])
    await expect(page.locator(`#${id}`)).toBeVisible();
  await page.getByRole("link", { name: /Explore the map/ }).first().click();
  await expect(
    page.getByRole("navigation", { name: "Cultural dimension" }),
  ).toBeVisible();
});

test("basemap failure does not block scene data", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === "firefox",
    "Headless Firefox has no WebGL driver on this machine.",
  );
  await page.route("https://tile.openstreetmap.org/**", (route) =>
    route.fulfill({ status: 503, body: "Unavailable" }),
  );
  await page.goto("/");
  await expect(page.locator(".basemap-notice")).toContainText(
    "Scene data is still available",
    { timeout: 60000 },
  );
  await expect(page.locator(".status")).toHaveText("", { timeout: 60000 });
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.getByRole("button", { name: "2019", exact: true }).click();
  await expect(page.locator(".map-caption")).toContainText("2019");
});
