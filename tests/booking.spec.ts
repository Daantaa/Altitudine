import { test, expect, type Page } from "@playwright/test";
import { formatInTimeZone } from "date-fns-tz";
import { randomUUID } from "node:crypto";

// Creates persistent resources. Opt in only on an isolated test project.
async function login(page: Page, role: "ADMIN" | "CUSTOMER") {
  await page.goto("/autentificare");
  await page
    .getByLabel("Adresă de e-mail")
    .fill(process.env["TEST_" + role + "_EMAIL"]!);
  await page
    .getByLabel("Parolă")
    .fill(process.env["TEST_" + role + "_PASSWORD"]!);
  await page.getByRole("button", { name: "Intră în cont" }).click();
  await expect(page).toHaveURL(role === "ADMIN" ? /\/admin$/ : /\/client$/);
}
test("Adăugare dronă, rezervare cu locația păstrată și anulare", async ({
  page,
  browser,
}) => {
  test.skip(
    process.env.TEST_WRITE_CATALOG !== "1",
    "Necesită o bază de date de test și conturi de administrator și client.",
  );
  test.setTimeout(120000);
  await login(page, "ADMIN");
  const model = "Test " + randomUUID();
  await expect(page.getByRole("heading", { name: "Panou general" })).toBeVisible();
  await page.getByRole("link", { name: "Adaugă dronă", exact: true }).click();
  const fill = async (name: string, value: string) =>
    page.locator('form [name="' + name + '"]').fill(value);
  await fill("model", model);
  await fill("description", "Dronă de test");
  await fill("category", "Test");
  await fill("autonomy_minutes", "35");
  await fill("weight_kg", "0,0001");
  await fill("hourly_price_mdl", "150,50");
  const save = page.getByRole("button", { name: "Salvează", exact: true });
  await save.click();
  await expect(page.getByText(/Introduceți o greutate/)).toBeVisible();
  await expect(page.locator("input[name=model]")).toHaveValue(model);
  await fill("weight_kg", "0,249");
  await save.click();
  await expect(page).toHaveURL(/admin\/drone\/[a-f0-9-]{36}/);
  const drone = new URL(page.url()).pathname.split("/").pop();
  await expect(page.locator("input[name=weight_kg]")).toHaveValue("0.249");
  await page.goto("/admin/locatii/nou");
  await fill("name", model);
  await fill("city", "Test");
  await fill("address", "Test");
  await page.locator("input[name=is_permitted]").check();
  await save.click();
  await expect(page).toHaveURL(/admin\/locatii\/[a-f0-9-]{36}/);
  const point = new URL(page.url()).pathname.split("/").pop()!;
  const customer = await browser.newPage({
    baseURL: new URL(page.url()).origin,
  });
  try {
    await login(customer, "CUSTOMER");
    const day = formatInTimeZone(
      new Date(Date.now() + 172800000),
      "Europe/Chisinau",
      "yyyy-MM-dd",
    );
    const target = "/client/rezervare/" + drone;
    const choose = async () => {
      await customer.goto(target);
      const location = customer.locator("select[name=l]");
      await location.selectOption(point);
      await customer.locator("input[name=start]").fill(day + "T12:00");
      await customer.locator("input[name=end]").fill(day + "T13:30");
      await expect(customer.getByText(/225,75 MDL/)).toBeVisible();
      await customer
        .getByRole("button", { name: "Verifică disponibilitatea" })
        .click();
      return location;
    };
    const location = await choose();
    const send = customer.getByRole("button", {
      name: "Confirmă și trimite cererea",
    });
    await expect(send).toBeVisible();
    await expect(location).toHaveValue(point);
    await send.click();
    await expect(customer).toHaveURL(/client\/inchirieri\/[a-f0-9-]{36}/);
    const rental = new URL(customer.url()).pathname;
    await expect(
      customer.getByText("225,75 MDL", { exact: true }),
    ).toBeVisible();
    await choose();
    await expect(
      customer.getByText(/Intervalul a fost deja rezervat/),
    ).toBeVisible();
    await customer.goto(rental);
    await customer.getByLabel("Motiv pentru anulare").fill("Test");
    customer.once("dialog", (dialog) => dialog.accept());
    await customer.getByRole("button", { name: "Anulează" }).click();
    await expect(
      customer.getByText("Anulată", { exact: true }).first(),
    ).toBeVisible();
    await choose();
    await expect(send).toBeVisible();
  } finally {
    await customer.close();
  }
});
