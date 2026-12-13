import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
const baseURL = process.env.PORTFOLIO_URL || "http://localhost:5174";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
const errors = [];
const links = new Set();
async function check(p, path) {
  await p.goto(path, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("h1");
  await p.evaluate(() => document.fonts.ready);
  const metrics = await p.evaluate(() => [
    document.documentElement.scrollWidth,
    innerWidth,
  ]);
  if (metrics[0] > metrics[1]) errors.push([path, metrics]);
  for (const link of await p
    .locator("a[href],img[src]")
    .evaluateAll((ns) =>
      ns.map(
        (n) =>
          new URL(
            n.getAttribute("href") || n.getAttribute("src"),
            document.baseURI,
          ).href,
      ),
    ))
    if (link.startsWith(locationBase())) links.add(link);
}
function locationBase() {
  return new URL(baseURL).origin + "/";
}
async function audit(p) {
  const results = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  for (const v of results.violations)
    errors.push([
      p.url(),
      v.id,
      v.nodes.length,
      v.nodes[0].target,
      v.nodes[0].failureSummary.slice(0, 180),
    ]);
}
try {
  const context = await browser.newContext({
    baseURL,
    reducedMotion: "reduce",
  });
  const p = await context.newPage();
  p.setDefaultTimeout(7500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.url().startsWith(locationBase()) && r.status() >= 400)
      errors.push([r.url(), r.status()]);
  });
  for (const width of [320, 390, 760, 1024, 1360]) {
    await p.setViewportSize({ width, height: 844 });
    await check(p, "/?view=compact");
    assert.equal(await p.locator("canvas").count(), 0);
    if (width === 390) {
      await p.locator(".menu").focus();
      await p.keyboard.press("Enter");
      await p.keyboard.press("Escape");
      assert.equal(
        await p.locator(".menu").getAttribute("aria-expanded"),
        "false",
      );
      await p.locator(".menu").click();
      await p.locator('nav a[href="#experience"]').click();
      assert.ok(p.url().endsWith("#experience"));
      await p.locator(".job summary").nth(1).click();
      await p.getByText("Pause Cedar shipments").click();
      assert.match(
        await p.locator(".explorer output").innerText(),
        /North could also face delays/,
      );
      await p.getByText("Try a workout").click();
      await p.getByText("Complete exercise").click();
      await p.getByText("Try the drawing grid").click();
      await p.getByRole("button", { name: "Sample", exact: true }).click();
      assert.ok((await p.locator(".sample rect").count()) > 0);
      await p.locator("#projects .more > summary").click();
      await p.locator(".photo button").last().click();
      await p.locator(".choices button").last().click();
      await audit(p);
    }
  }
  await p.goto("/");
  assert.equal(await p.evaluate(() => scrollY), 0);
  await p.locator("dialog[open]").waitFor();
  await audit(p);
  await p.locator(".paths button").click();
  await p.mouse.wheel(0, 150);
  assert.equal(await p.locator("dialog[open]").count(), 0);
  await p.goto("/?view=compact");
  if (process.env.CAPTURE)
    for (const id of ["experience", "projects", "research", "about"]) {
      await p.locator("#" + id).evaluate((e) => e.scrollIntoView());
      await p.waitForTimeout(400);
      await p.screenshot({ path: process.env.CAPTURE + "/" + id + ".png" });
    }
  for (const id of ["ibotta", "tmic", "chipt"]) {
    await p.setViewportSize({ width: 390, height: 844 });
    await check(p, "/work/" + id + "/#results");
    assert.ok(
      Math.abs(
        await p
          .locator("#results")
          .evaluate((e) => e.getBoundingClientRect().top),
      ) < 160,
    );
    const demo = p.locator(".explorer");
    const click = (name) =>
      demo.getByRole("button", { name, exact: true }).click();
    const result = () => demo.locator("output").innerText();
    if (id === "ibotta") {
      await demo.locator("input").check();
      await click("88");
      assert.equal(
        await demo.getByRole("button", { name: "5", exact: true }).count(),
        0,
      );
      await click("9");
      assert.match(await result(), /Decaf beans/);
    } else if (id === "chipt") {
      await click("Approve draft");
      assert.match(await result(), /exception/);
      await click("Edit to exclude exams");
      assert.match(await result(), /Published/);
    } else {
      assert.match(await result(), /0.625/);
      await demo.locator("input").fill("75");
      assert.match(await result(), /0.750/);
    }
    await audit(p);
  }
  await p.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === "webgl2" ? null : orig.call(this, type, ...args);
    };
  });
  await p.goto("/#barafu", { waitUntil: "domcontentloaded" });
  await p.waitForURL("**/climb/#barafu");
  await check(p, "/climb/");
  await p.locator(".scene-fallback").first().waitFor();
  assert.match(
    await p.locator(".gfx [aria-pressed=true]").innerText(),
    /AUTO.*LITE/i,
  );
  await p.locator(".gfx button").nth(1).click();
  await p.reload();
  assert.match(
    await p.locator(".gfx [aria-pressed=true]").innerText(),
    /^full$/i,
  );
  await p.locator(".gfx button").first().click();
  await p.locator(".map-toggle").click();
  await p.locator(".trailmap svg").waitFor();
  await p.locator(".map-toggle").click();
  await p.goto("/climb/#barranco");
  await p.locator("#barranco .pitches").first().waitFor();
  assert.equal(await p.locator(".route details,.crag details").count(), 0);
  assert.equal(await p.locator(".trail-thumb img").count(), 4);
  assert.equal(await p.locator(".poster-thumb").count(), 5);
  assert.equal(await p.locator(".crag").count(), 8);
  await audit(p);
  await p.locator(".heli").click();
  await p.locator(".text-resume summary").click();
  await p.locator(".heli").click();
  for (const link of links) {
    const u = new URL(link);
    if (
      u.pathname.endsWith("/") ||
      u.pathname.endsWith(".pdf") ||
      u.pathname.endsWith(".webp") ||
      u.pathname.endsWith(".png")
    ) {
      const file =
        "dist" +
        decodeURIComponent(u.pathname) +
        (u.pathname.endsWith("/") ? "index.html" : "");
      if (!existsSync(file)) errors.push(file);
    }
  }
  assert.equal(existsSync("dist/transcript/Steven-Kiss-Transcript.pdf"), false);
  console.log("Checked", links.size, "local URLs and assets");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
