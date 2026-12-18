import { expect, test } from "@playwright/test";

test("desktop keyboard navigation reaches the dashboard and login preview", async ({ page }) => {
  const response = await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  await expect(page.getByText("Aperçu local uniquement")).toBeVisible();

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Aller au contenu" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await expect(page.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();

  await page.goto("/");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Tableau de bord", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Connexion", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/connexion");
  await expect(page.getByRole("heading", { name: "Connexion", exact: true })).toBeVisible();
  await expect(page.getByLabel("Adresse e-mail")).toBeDisabled();
  await expect(page.getByLabel("Mot de passe")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Se connecter" })).toBeDisabled();
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });

  test("menu traps and returns focus, and both routes fit the viewport", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Navigation principale" })).toBeHidden();

    const trigger = page.getByRole("button", { name: "Ouvrir le menu" });
    await trigger.tap();
    const drawer = page.getByRole("dialog", { name: "Menu principal" });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("button", { name: "Fermer le menu" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(drawer.getByRole("link", { name: "Tableau de bord" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.tap();
    await drawer.getByRole("link", { name: "Tableau de bord" }).tap();
    await expect(drawer).toBeHidden();
    expect(await page.locator("html").evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(360);

    await page.getByRole("link", { name: "Connexion", exact: true }).tap();
    await expect(page).toHaveURL("/connexion");
    await expect(page.getByRole("heading", { name: "Connexion", exact: true })).toBeVisible();
    expect(await page.locator("html").evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(360);
    await page.getByRole("link", { name: "Retour au tableau de bord local" }).tap();
    await expect(page).toHaveURL("/");
  });
});
