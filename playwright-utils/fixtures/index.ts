import { test as base, expect } from "@playwright/test";

const API_URL = "https://conduit-api.bondaracademy.com/api";

type Fixtures = {
  createdArticleSlugs: string[];
};

export const test = base.extend<Fixtures>({
  createdArticleSlugs: async ({ page, request }, use) => {
    const slugs: string[] = [];
    await use(slugs);
    if (slugs.length === 0) return;
    const token = await page.evaluate(() => localStorage.getItem("jwtToken"));
    for (const slug of slugs) {
      await request.delete(`${API_URL}/articles/${slug}`, {
        headers: { Authorization: `Token ${token}` },
      });
    }
  },
});

export { expect };
