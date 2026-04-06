import { test, expect } from "@playwright/test";

test.describe("Frontend-Backend Integration", () => {
  test("should display project list and create a new project", async ({ page }) => {
    // 1. Go to homepage
    console.log("Step 1: Opening homepage...");
    await page.goto("http://localhost:3000");
    await page.screenshot({ path: "e2e/screenshots/01-homepage.png" });
    console.log("Screenshot: 01-homepage.png");

    // 2. Verify the page loaded
    await expect(page.locator("h1")).toContainText("Projects");
    console.log("✓ Homepage loaded successfully");

    // 3. Click "New Project" button
    console.log("Step 2: Clicking 'New Project'...");
    await page.click("text=New Project");
    await page.waitForURL("**/projects/new");
    await page.screenshot({ path: "e2e/screenshots/02-new-project-form.png" });
    console.log("Screenshot: 02-new-project-form.png");

    // 4. Fill in the form - Section 1: Identity
    console.log("Step 3: Filling in project identity...");
    await page.locator('input').first().fill("Test Project - Automated");
    await page.locator('textarea').first().fill("This is an automated test project created by Playwright");
    await page.screenshot({ path: "e2e/screenshots/03-identity-filled.png" });

    // Click Next to go to Section 2
    await page.click("text=Next →");
    await page.waitForTimeout(500);
    console.log("✓ Identity section completed");

    // 5. Fill Section 2: Location & Population
    console.log("Step 4: Filling in population details...");
    // Select country - click the select trigger
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.waitForTimeout(300);
    await page.locator('text=Kenya').click();
    await page.waitForTimeout(300);

    // Fill population description
    await page.locator('textarea').first().fill("Adults aged 18-65 in urban areas");

    // Fill population size
    await page.locator('input[type="number"]').first().fill("5000000");

    await page.screenshot({ path: "e2e/screenshots/04-population-filled.png" });
    await page.click("text=Next →");
    await page.waitForTimeout(500);
    console.log("✓ Population section completed");

    // 6. Fill Section 3: Disease & Intervention
    console.log("Step 5: Filling in intervention details...");
    await page.locator('input').first().fill("Cardiovascular disease");

    // Select intervention type
    await page.locator('[data-slot="select-trigger"]').first().click();
    await page.waitForTimeout(300);
    await page.locator('text=Health service delivery').click();
    await page.waitForTimeout(300);

    await page.locator('textarea').first().fill("Primary care screening program for early detection");

    await page.screenshot({ path: "e2e/screenshots/05-intervention-filled.png" });
    await page.click("text=Next →");
    await page.waitForTimeout(500);
    console.log("✓ Intervention section completed");

    // 7. Fill Section 4: Budget & Timeline
    console.log("Step 6: Filling in budget...");
    await page.locator('input[type="number"]').first().fill("2500000");
    // Keep default years

    await page.screenshot({ path: "e2e/screenshots/06-budget-filled.png" });
    await page.click("text=Next →");
    await page.waitForTimeout(500);
    console.log("✓ Budget section completed");

    // 8. Section 5: Coverage Parameters (using defaults)
    console.log("Step 7: Coverage parameters (using defaults)...");
    await page.screenshot({ path: "e2e/screenshots/07-coverage-section.png" });

    // 9. Click "Run Impact Model" to submit
    console.log("Step 8: Submitting project...");
    await page.click("text=Run Impact Model");

    // Wait for API call to complete
    await page.waitForTimeout(3000);
    await page.screenshot({ path: "e2e/screenshots/08-after-submit.png" });
    console.log("✓ Project submitted");

    // 10. Go back to homepage to verify project was created
    console.log("Step 9: Verifying project was created...");
    await page.goto("http://localhost:3000");
    await page.waitForTimeout(1000);
    await page.screenshot({ path: "e2e/screenshots/09-final-homepage.png" });

    // Verify the new project appears
    const projectCard = page.locator("text=Test Project - Automated");
    await expect(projectCard).toBeVisible({ timeout: 10000 });
    console.log("✓ Project 'Test Project - Automated' is visible on homepage");

    console.log("\n=== All tests passed! ===");
  });
});
