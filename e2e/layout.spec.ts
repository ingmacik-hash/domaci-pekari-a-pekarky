import { expect, test, type Page } from "@playwright/test";
import { APP_PSEUDO, ORIGINAL } from "./servers";

// `networkidle`: kliknutie pred hydratáciou by sa vo vývojovom režime stratilo.

/** Text, poloha a vzhľad každého prvku hlavičky a päty. Poloha je voči začiatku svojej časti. */
async function snapshot(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() =>
    [".site-header", ".site-footer"].flatMap((part) => {
      const root = document.querySelector(part)!;
      const origin = root.getBoundingClientRect();
      const describe = (element: Element) => {
        const box = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return {
          part,
          // Medzery v zdrojovom HTML nie sú vidieť, ich vplyv na vzhľad zachytí poloha.
          // Celá časť obsahuje aj skryté prvky, porovnáva sa po jednotlivých prvkoch.
          text: element === root ? null : element.textContent!.replace(/\s+/g, ""),
          placeholder: element.getAttribute("placeholder"),
          label: element.getAttribute("aria-label"),
          box: [box.x, box.y - origin.y, box.width, box.height].map(Math.round),
          color: style.color,
          background: style.backgroundColor,
          font: `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
        };
      };
      const items = root.querySelectorAll("a, button, input, h4, p, .logo, .logo-mark, .badge, .sep");
      return [root, ...items].filter((element) => element.checkVisibility()).map(describe);
    }),
  );
}

test("hlavička a päta sú zhodné s pôvodným webom", async ({ page, context }) => {
  const original = await context.newPage();
  await original.goto(ORIGINAL);
  await original.locator("#main-nav a").first().waitFor();
  await page.goto("/", { waitUntil: "networkidle" });
  if (test.info().project.name === "mobil") await page.locator(".view-switch").waitFor();

  const expected = await snapshot(original);
  expect(expected.length).toBeGreaterThan(30);
  expect(await snapshot(page)).toEqual(expected);

  for (const target of [page, original]) await target.locator(".nav-dd-btn").click();
  expect(await snapshot(page)).toEqual(await snapshot(original));

  if (test.info().project.name === "mobil") {
    for (const target of [page, original]) {
      await target.locator(".nav-dd-btn").click();
      await target.locator(".menu-btn").click();
    }
    await expect(page.locator(".menu-btn")).toHaveAttribute("aria-expanded", "true");
    expect(await snapshot(page)).toEqual(await snapshot(original));
  }
});

test("menu kategórií sa zavrie klávesom Escape aj kliknutím mimo", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const button = page.locator(".nav-dd-btn");
  const menu = page.locator(".nav-dd-menu");

  await button.click();
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(button).toBeFocused();

  await button.click();
  await page.locator(".copyright").click();
  await expect(menu).toBeHidden();
});

test("nehotové odkazy v päte povedia, že sa pripravujú", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.locator(".site-footer").getByText("Kontakt").click();
  await expect(page.getByRole("status")).toHaveText("Pripravujeme – túto funkciu spustíme čoskoro.");
});

test("na mobile sa dá prepnúť počítačová verzia a späť", async ({ page }) => {
  test.skip(test.info().project.name !== "mobil");
  await page.goto("/", { waitUntil: "networkidle" });
  const viewport = page.locator('meta[name="viewport"]');
  await page.getByText("Zobraziť počítačovú verziu").click();
  await expect(viewport).toHaveAttribute("content", "width=1200");
  // Na zmenšenej stránke Playwright počíta súradnice kliknutia zle, preto klávesnica.
  await page.getByText("Zobraziť mobilnú verziu").press("Enter");
  await expect(viewport).toHaveAttribute("content", /width=device-width/);
});

test("druhý slovník sa prejaví v celej hlavičke a päte", async ({ page }) => {
  await page.goto(APP_PSEUDO);
  await expect(page.locator("html")).toHaveAttribute("lang", "en-XA");

  const untranslated = await page.evaluate(() => {
    // Názvy kategórií sú obsah z databázy, nie text rozhrania.
    const isCategory = (node: Node) => node.parentElement?.closest('a[href^="/kategoria/"]');
    const found: string[] = [];
    for (const root of document.querySelectorAll(".site-header, .site-footer")) {
      let text = "";
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) if (!isCategory(walker.currentNode)) text += walker.currentNode.textContent;
      for (const element of root.querySelectorAll("[aria-label], [placeholder], [title]"))
        for (const name of ["aria-label", "placeholder", "title"]) text += element.getAttribute(name) ?? "";
      found.push(...(text.replace(/\[[^\]]*\]/g, "").match(/\p{L}+/gu) ?? []));
    }
    return found;
  });
  expect(untranslated).toEqual([]);
});
