# Coverage Plan: Create and publish a new article

**Actor:** Authenticated standard user (`user` project, storageState from `tests/auth.setup.ts`); the guest role is used for one authorization case
**Feature area:** Article editor (`/editor`) → article page (`/article/:slug`) → home feed (`/`)
**Primary goal:** A logged-in user publishes an article with a title, description, body and tags, and it appears in the Global Feed.
**Suggested file:** `tests/user/article-create.spec.ts` (new); guest case in `tests/guest/article-create.spec.ts` (new)
**Existing related tests:** none (only placeholder smoke tests in `tests/user/smoke.spec.ts` and `tests/guest/smoke.spec.ts`)

## Context

The user described the happy path for creating an article. This plan lists every user-visible branch of that flow, so `pw-new-test` can generate tests from it. Source read: `features/article/pages/editor/editor.component.{ts,html}`, `article.component.html`, `home.component.{ts,html}`, `article-list.component.ts`, `article-preview.component.ts`, `shared/components/list-errors.component.*`, `app.routes.ts`, `core/layout/header.component.html`.

## Assumptions

- **Redirect target differs from the scenario.** On success, `EditorComponent.submitForm` navigates to `/article/<slug>`, not to the home page. The happy path therefore checks the article page first, then the user clicks **Home** → **Global Feed** to find the article.
- **The default home tab is "Your Feed" for logged-in users** (`home.component.ts` calls `setListTo("feed")`), so the user must click **Global Feed** on purpose.
- Login comes from the existing `auth-setup` storageState. The tests do not repeat the login UI steps, because `auth.setup.ts` already covers them.
- Article titles carry a unique suffix (for example a timestamp), so each test's article is the newest one in the Global Feed and appears on page 1 (limit 10).
- Every created article is deleted after its test (with **Delete Article** in the UI or through the API, in a fixture), because the Global Feed is shared with other students.
- "Global Feed" / "Your Feed" are `<a>` elements without `href`, so they have no `link` role. A `data-testid` or a text locator will be needed (per the rules).
- Tag chips in the editor are `<span>`s with no role, and the remove icon is an `<i>` with no text. Removing a tag will likely need a `data-testid` added to the source.

## Test cases

### Happy path

1. **User can publish an article and see it in the Global Feed** — the full parent scenario _(P0)_

   - Pre: logged in; unique title; two tags
   - Steps: open home → click "New Article" in the nav → fill Article Title, "What's this article about?", the body → type a tag + Enter, then a second tag + Enter → click "Publish Article" → click "Home" in the nav → click "Global Feed"
   - Expect: after publishing, the URL is `/article/<slug>`, the article page heading equals the title, the body is rendered, and both tags appear in the article's tag list. In the Global Feed, the first preview shows the same title and description, the author's username and both tags.

2. **User can publish an article without tags** — tags are optional _(P1)_

   - Pre: logged in
   - Steps: fill title / description / body only → Publish
   - Expect: the article page opens with the title and an empty tag list; the preview in the Global Feed has no tag pills

3. **User sees markdown body rendered as formatted content** — the body goes through the `markdown` pipe _(P1)_

   - Pre: logged in
   - Steps: body with `# Heading` and `**bold**` → Publish
   - Expect: the article page shows an h1 "Heading" and bold text, not raw markdown characters

4. **User can open the published article from the Global Feed** — preview link → article page (cross-page linking) _(P2)_

   - Pre: an article has just been published
   - Steps: Home → Global Feed → click the article preview
   - Expect: the article page heading matches the title taken from the preview

5. **New tag appears in Popular Tags and filters the feed** _(P2, ?)_
   - Pre: logged in; a unique tag name
   - Steps: publish with the unique tag → Home → click the tag under Popular Tags
   - Expect: the tag tab is active and the feed contains the article. `?` The Popular Tags list may be capped or ranked by the API, so a new tag may not show up.

### Edge cases

6. **User can add a tag by typing it and publishing without pressing Enter** — `submitForm` calls `addTag()` for the text still in the field _(P1)_

   - Steps: type a tag, do not press Enter → Publish
   - Expect: the tag appears on the article page

7. **Duplicate tag is added only once** — `addTag` skips a tag already in `tagList` _(P1)_

   - Steps: enter "qa" + Enter twice
   - Expect: the editor shows one "qa" chip, and the published article has one "qa" tag

8. **Whitespace-only tag is ignored** _(P2)_

   - Steps: type " " + Enter
   - Expect: no chip appears and the tag field is cleared

9. **User can remove a tag before publishing** — `removeTag` _(P1)_

   - Steps: add tags "a" and "b" → click the × on "a" → Publish
   - Expect: the editor shows only "b", and the published article has only "b"

10. **Tags are case-sensitive and not trimmed for dedupe** _(P2, ?)_

    - Steps: add "QA" and "qa"
    - Expect: two chips are shown. `?` The backend may normalize tag case.

11. **User can publish an article with unicode and special characters** _(P2)_

    - Steps: title / description / body with emoji, accented letters and `<script>`-like text → Publish
    - Expect: the title shows verbatim on the article page and in the feed, and the HTML is escaped (the title is not rendered as markup)

12. **Publish button is disabled while submitting** — the `fieldset [disabled]="isSubmitting"` prevents a double submit _(P2)_

    - Steps: fill the form → click Publish → check the button state immediately
    - Expect: the button and inputs are disabled until navigation, and only one article with that title exists in the Global Feed

13. **Editor form is empty after a page refresh** _(P2)_
    - Steps: fill the fields → reload `/editor`
    - Expect: all fields are empty and no article was created

### Negative cases

14. **User sees error when publishing with an empty title** _(P1, ?)_

    - Steps: fill description + body, leave the title empty → Publish
    - Expect: an error item appears under the error messages (format `"<field> <message>"`, for example `title can't be blank` `?` exact API wording to confirm), the URL stays `/editor`, and the form is re-enabled

15. **User sees error when publishing with an empty description** _(P1, ?)_ — same pattern as 14, with `description …`

16. **User sees error when publishing with an empty body** _(P1, ?)_ — same pattern as 14, with `body …`

17. **User sees errors when publishing an empty form** _(P1, ?)_

    - Expect: one error item per missing field, and no navigation

18. **User sees error when publishing a duplicate title** _(P2, ?)_

    - Pre: an article with title X already exists (created through the API or in an earlier step)
    - Steps: publish another article with title X
    - Expect: either an error such as `title must be unique` or a successful publish with a different slug. `?` The backend behavior is unknown; confirm it first.

19. **Guest cannot access the article editor** — the `/editor` guard requires authentication _(P1)_
    - Pre: guest (`tests/guest/`)
    - Steps: visit home → check the nav; deep-link to `/editor`
    - Expect: "New Article" is not in the nav. With the deep link, the editor form is not rendered (the guard returns `false`, so no redirect happens; the page is not the editor).

## Out of scope

- Login UI validation (wrong password and so on): this belongs to a separate auth coverage plan; `auth.setup.ts` already covers the login steps.
- Editing or deleting articles and the ownership redirect on `/editor/:slug` belong to the edit/delete scenario, not to creation.
- Max length of the title or body: there is no client limit and the backend limit is unknown, so it is not reliably observable.
- Network or API outage while publishing: this needs request mocking and is not a user-realistic E2E path.
- Article appearing in a follower's "Your Feed": this needs a second user account that the project does not have.
- Expired or invalid JWT mid-flow: the token interceptor behavior is better covered with API/unit tests.

## Open questions

- Should the happy path stay as "article page → Home → Global Feed" (what the app does), or is the stated "redirected to home" an expected behavior that the app is missing?
- Exact backend validation messages for empty title / description / body (cases 14–17)?
- Does the API reject duplicate titles (case 18) and normalize tag case (case 10)?
- Will we add `data-testid`s for the feed tabs, the editor tag chips / remove icon and the article preview cards, as the locator rules require?
- Cleanup: delete through a UI step at the end of the test, or through an API fixture in `playwright-utils/fixtures/`?

## Verification (after tests are generated)

- `npx playwright test tests/user/article-create.spec.ts --project=user` and `npx playwright test tests/guest --project=guest` pass with `.env.test.local` providing `BASE_URL`, `USER_EMAIL` and `USER_PASSWORD`.
- No test articles are left in the Global Feed after the run.
