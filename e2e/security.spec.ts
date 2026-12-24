import { expect, test } from "@playwright/test";

test("stránky nemajú chyby CSP, hydratácie ani iné chyby v konzole", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));

  await page.goto("/", { waitUntil: "networkidle" });
  await page.locator(".nav-dd-btn").click();
  await expect(page.locator(".nav-dd-menu")).toBeVisible();
  expect(problems).toEqual([]);
});

test("vložený skript bez nonce sa nespustí", async ({ page }) => {
  await page.route("/", async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace(
      "</body>",
      '<script>window.injected = "script"</script><img src="x" onerror="window.injected = \'onerror\'"></body>',
    );
    await route.fulfill({ response, body: html });
  });
  const blocked = page.waitForEvent("console", (message) => /Content Security Policy/.test(message.text()));
  await page.goto("/", { waitUntil: "networkidle" });
  await blocked;
  expect(await page.evaluate(() => (window as { injected?: string }).injected)).toBeUndefined();
});

test("každá odpoveď má bezpečnostné hlavičky a stránka vždy nový nonce", async ({ request }) => {
  const nonce = async () => {
    const response = await request.get("/");
    return /'nonce-([^']+)'/.exec(response.headers()["content-security-policy"] ?? "")?.[1];
  };
  const first = await nonce();
  expect(first).toBeTruthy();
  expect(await nonce()).not.toBe(first);

  for (const path of ["/", "/api/health", "/icons/icon-192.png"]) {
    const headers = (await request.get(path)).headers();
    expect(headers).toMatchObject({
      "x-content-type-options": "nosniff",
      "x-frame-options": "SAMEORIGIN",
      "referrer-policy": "strict-origin-when-cross-origin",
    });
    expect(headers["x-powered-by"]).toBeUndefined();
  }
});

test("interné súbory a neznáme adresy vrátia 404", async ({ page, request }) => {
  for (const path of ["/docs/01-zadanie.md", "/povodny-web/index.html", "/messages/sk.json", "/.env"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  await page.goto("/neexistuje");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Stránka sa nenašla");
  await expect(page).toHaveTitle("Stránka sa nenašla – Domáci pekári a pekárky");
  await expect(page.locator(".site-header")).toBeVisible();
});
