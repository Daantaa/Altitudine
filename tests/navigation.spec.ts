import { test, expect } from "@playwright/test";
test("navigare publică", async ({ page, isMobile }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("Vezi lumea");
  await expect(page.locator(".scene img")).toHaveJSProperty("complete", true);
  await expect(page.locator("footer")).not.toContainText("TheSachuHopes");
  await page.getByRole("button", { name: "Imaginea următoare" }).click();
  await expect(page.locator(".show-controls a")).toHaveText("Filmare");
  await page.getByRole("link", { name: "Explorează dronele" }).click();
  await expect(page).toHaveURL(/\/drone$/);
  await page.goBack();
  await page.goForward();
  if (isMobile) await page.getByRole("button", { name: "Meniu" }).click();
  await page
    .locator("header")
    .getByRole("link", { name: "Înregistrare" })
    .click();
  await expect(page.getByLabel("Telefon")).toHaveValue("+373");
  await page.getByLabel("Telefon").fill("069 123 456");
  await expect(
    page.getByText("Introduceți un număr valid din Republica Moldova."),
  ).toHaveCount(0);
  for (const path of [
    "/",
    "/drone",
    "/autentificare",
    "/inregistrare",
    "/recuperare-parola",
    "/client",
    "/admin",
  ]) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    if (path === "/client" || path === "/admin")
      await expect(page).toHaveURL(/autentificare/);
  }
});
for (const role of ["CUSTOMER", "ADMIN"]) {
  test("acces " + role, async ({ page }) => {
    const email = process.env["TEST_" + role + "_EMAIL"],
      password = process.env["TEST_" + role + "_PASSWORD"];
    test.skip(!email || !password, "Necesită cont de test confirmat");
    await page.goto("/autentificare");
    await page.getByLabel("Adresă de e-mail").fill(email!);
    await page.getByLabel("Parolă").fill(password!);
    await page.getByRole("button", { name: "Intră în cont" }).click();
    await expect(page).toHaveURL(role === "ADMIN" ? /\/admin$/ : /\/client$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(role === "ADMIN" ? /\/admin$/ : /\/client$/);
  });
}
