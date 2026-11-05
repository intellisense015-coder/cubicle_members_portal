import { test, expect } from "@playwright/test";

test("member login and dashboard rendering", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel(/password/i).fill("demo");
  await page.getByRole("button", { name: /sign in to member/i }).click();
  await expect(page).toHaveURL(/dashboard/);
  await expect(page.getByText("Upcoming booking")).toBeVisible();
  await expect(page.getByText("Quick actions")).toBeVisible();
  await expect(page.getByText("Room availability", { exact: false })).toHaveCount(0);
});

test("creating a booking", async ({ page }) => {
  await page.goto("/bookings");
  await page.getByRole("button", { name: /new booking/i }).click();
  await expect(page.getByRole("heading", { name: "Book a room" })).toBeVisible();
  await page.getByRole("button", { name: "Select room" }).first().click();
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByLabel("Booking purpose").fill("Planning session");
  await page.getByRole("button", { name: /review booking/i }).click();
  await page.getByRole("button", { name: /confirm booking/i }).click();
  await expect(page.getByText("Booking confirmed")).toBeVisible();
});

test("registering a visitor and sending an issue", async ({ page }) => {
  await page.goto("/visitors");
  await page.getByLabel("Visitor name").fill("Test Visitor");
  await page.getByLabel("Purpose").fill("Client meeting");
  await page.getByRole("button", { name: /register visitor/i }).last().click();
  await expect(page.getByText("Test Visitor")).toBeVisible();
  await page.goto("/issues");
  await page.getByLabel("Title").fill("Test issue");
  await page.getByPlaceholder("Add context for the team").fill("This is a test issue with enough detail.");
  await page.getByRole("button", { name: /send issue/i }).click();
  await expect(page.getByText("Issue has been sent")).toBeVisible();
  await expect(page.getByText("Test issue")).toBeVisible();
});

test("admin workspace remains available in demo mode", async ({ page }) => {
  await page.goto("/admin/issues");
  await expect(page.getByText("Issue tracker")).toBeVisible();
});
