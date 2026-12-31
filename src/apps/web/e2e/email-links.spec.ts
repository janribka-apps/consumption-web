import { expect, mockApi, test } from "./support/mockApi";

test("passwordResetLinkSetsNewPassword", async ({ page }) => {
  const verifyRequests = await mockApi(
    page,
    "POST",
    "web/passwordReset/verifyToken",
  );
  const resetRequests = await mockApi(page, "POST", "web/passwordReset/reset");

  await page.goto("/obnova-hesla#reset-token");
  await page.getByLabel("Heslo", { exact: true }).fill("Password123");
  await page.getByLabel("Potvrzení hesla").fill("Password123");
  await page.getByRole("button", { name: "Změnit heslo" }).click();

  await expect(page).toHaveURL(/\/obnova-hesla-uspech$/);
  expect(verifyRequests[0].url()).not.toContain("reset-token");
  expect(verifyRequests[0].postDataJSON()).toEqual({ token: "reset-token" });
  expect(resetRequests[0].postDataJSON()).toEqual({
    password: "Password123",
    confirmPassword: "Password123",
    token: "reset-token",
  });
});

test("expiredPasswordResetLinkOffersNewOne", async ({ page }) => {
  await mockApi(page, "POST", "web/passwordReset/verifyToken", {
    status: 410,
    body: { tokenError: ["expiredToken"] },
  });

  await page.goto("/obnova-hesla#reset-token");
  await page.getByRole("button", { name: "Obnovit heslo" }).click();

  await expect(page).toHaveURL(/\/zapomenute-heslo$/);
});

test("verificationLinkVerifiesEmail", async ({ page }) => {
  const requests = await mockApi(page, "POST", "web/verifyEmail/verify");

  await page.goto("/overeni-emailu#verify-token");

  await expect(page).toHaveURL(/\/overeni-emailu-uspech$/);
  expect(requests[0].url()).not.toContain("verify-token");
  expect(requests[0].postDataJSON()).toEqual({ token: "verify-token" });
});

for (const path of ["/obnova-hesla", "/overeni-emailu"]) {
  test(`linkWithoutTokenShowsMissingToken ${path}`, async ({ page }) => {
    await page.goto(path);

    await expect(page.getByText("Chybí bezpečnostní odkaz")).toBeVisible();
  });
}
