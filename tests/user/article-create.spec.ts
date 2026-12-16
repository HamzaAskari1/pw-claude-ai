import { test, expect } from "../../playwright-utils/fixtures";

test.describe("Create article", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "New Article" })
      .click();
  });

  test("User can publish an article and see it in the Global Feed", async ({
    page,
    createdArticleSlugs,
  }) => {
    const articleTitle = `Playwright article ${Date.now()}`;
    const articleDescription = "Article created by an automated test";
    const articleBody = "This is the body of the automated test article.";
    const articleTags = ["automation", "playwright"];
    await page
      .getByRole("textbox", { name: "Article Title" })
      .fill(articleTitle);
    await page
      .getByRole("textbox", { name: "What's this article about?" })
      .fill(articleDescription);
    await page
      .getByRole("textbox", { name: "Write your article (in markdown)" })
      .fill(articleBody);
    for (const tag of articleTags) {
      await page.getByRole("textbox", { name: "Enter tags" }).fill(tag);
      await page.getByRole("textbox", { name: "Enter tags" }).press("Enter");
    }
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page).toHaveURL(/\/article\/.+/);
    createdArticleSlugs.push(page.url().split("/article/")[1]);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      articleTitle,
    );
    await expect(page.getByTestId("article-body")).toHaveText(articleBody);
    await expect(
      page.getByTestId("article-tag-list").getByRole("listitem"),
    ).toHaveText(articleTags);
    await expect(page.getByTestId("nav-profile-link")).toBeVisible();
    const usernameValue = (await page
      .getByTestId("nav-profile-link")
      .textContent())!.trim();
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Home" })
      .click();
    await page.getByText("Global Feed").click();
    const articlePreviewCard = page
      .getByTestId("article-preview-card")
      .filter({ hasText: articleTitle });
    await expect(articlePreviewCard.getByRole("heading")).toHaveText(
      articleTitle,
    );
    await expect(articlePreviewCard).toContainText(articleDescription);
    await expect(
      articlePreviewCard.getByRole("link", { name: usernameValue }),
    ).toBeVisible();
    await expect(articlePreviewCard.getByRole("listitem")).toHaveText(
      articleTags,
    );
  });

  test("Duplicate tag is added only once", async ({
    page,
    createdArticleSlugs,
  }) => {
    const articleTitle = `Playwright duplicate tag ${Date.now()}`;
    await page
      .getByRole("textbox", { name: "Article Title" })
      .fill(articleTitle);
    await page
      .getByRole("textbox", { name: "What's this article about?" })
      .fill("Duplicate tag check");
    await page
      .getByRole("textbox", { name: "Write your article (in markdown)" })
      .fill("Body for duplicate tag check.");
    const tagInput = page.getByRole("textbox", { name: "Enter tags" });
    await tagInput.fill("testing");
    await tagInput.press("Enter");
    await tagInput.fill("testing");
    await tagInput.press("Enter");
    await expect(tagInput).toHaveValue("");
    await expect(page.getByTestId("editor-tag-chip")).toHaveText(["testing"]);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page).toHaveURL(/\/article\/.+/);
    createdArticleSlugs.push(page.url().split("/article/")[1]);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      articleTitle,
    );
    await expect(
      page.getByTestId("article-tag-list").getByRole("listitem"),
    ).toHaveText(["testing"]);
  });

  test("Whitespace-only tag is ignored", async ({ page }) => {
    const tagInput = page.getByRole("textbox", { name: "Enter tags" });
    await tagInput.fill("   ");
    await tagInput.press("Enter");
    await expect(tagInput).toHaveValue("");
    await expect(page.getByTestId("editor-tag-chip")).toHaveCount(0);
  });
});
