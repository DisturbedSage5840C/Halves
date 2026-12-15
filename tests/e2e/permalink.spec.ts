import { expect, test, type Page } from '@playwright/test';

const CODE = 'abcd1234';
const TOKEN = 'a'.repeat(43);

/** Answers `/reveal` with a fixed status and records the credentials sent. */
async function mockReveal(page: Page, status: number): Promise<string[]> {
  const authorizations: string[] = [];
  await page.route(`**/api/sessions/${CODE}/reveal`, async (route) => {
    authorizations.push(route.request().headers()['authorization'] ?? '');
    await route.fulfill({ status, json: { error: 'mocked' } });
  });
  return authorizations;
}

test('removes the token from the address bar without sending it in a URL', async ({
  page,
}) => {
  const urls: string[] = [];
  page.on('request', (request) => urls.push(request.url()));
  await mockReveal(page, 401);

  await page.goto(`/s/${CODE}#k=${TOKEN}`);

  await expect(page.getByText('This strip is private.')).toBeVisible();
  await expect(page).toHaveURL(`/s/${CODE}`);
  // The app router keeps its own history state, so back and forward still work.
  expect(await page.evaluate(() => window.history.state?.__NA)).toBe(true);
  // The first request is the navigation itself, which the browser reports whole.
  expect(urls.slice(1).filter((url) => url.includes(TOKEN))).toEqual([]);
});

test('keeps the seat on this device after the fragment is gone', async ({
  page,
}) => {
  const authorizations = await mockReveal(page, 403);
  await page.goto(`/s/${CODE}#k=${TOKEN}`);
  await expect(
    page.getByRole('link', { name: 'Finish your half' }),
  ).toBeVisible();
  await expect(page).toHaveURL(`/s/${CODE}`);

  authorizations.length = 0;
  await page.reload();

  await expect(
    page.getByRole('link', { name: 'Finish your half' }),
  ).toBeVisible();
  expect(authorizations).toContain(`Bearer ${TOKEN}`);
});

const NARROW_VIEWPORT = { width: 360, height: 740 };

async function hasHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(
    (width) => document.documentElement.scrollWidth > width,
    NARROW_VIEWPORT.width,
  );
}

test.describe('at 360 px', () => {
  test.use({ viewport: NARROW_VIEWPORT });

  test('a stranger sees the private page without sideways scroll', async ({
    page,
  }) => {
    await mockReveal(page, 401);
    await page.goto(`/s/${CODE}`);

    await expect(page.getByText('This strip is private.')).toBeVisible();
    expect(await hasHorizontalScroll(page)).toBe(false);
  });

  test('an expired strip says so without sideways scroll', async ({ page }) => {
    await mockReveal(page, 404);
    await page.goto(`/s/${CODE}#k=${TOKEN}`);

    await expect(
      page.getByText('This strip has expired or does not exist.'),
    ).toBeVisible();
    expect(await hasHorizontalScroll(page)).toBe(false);
  });

  test('an unreachable server offers a retry without sideways scroll', async ({
    page,
  }) => {
    await mockReveal(page, 500);
    await page.goto(`/s/${CODE}#k=${TOKEN}`);

    await expect(
      page.getByText('We could not reach the server.'),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    expect(await hasHorizontalScroll(page)).toBe(false);
  });

  test('retrying after an outage still uses the linked token', async ({
    page,
  }) => {
    const authorizations = await mockReveal(page, 500);
    await page.goto(`/s/${CODE}#k=${TOKEN}`);
    await expect(page).toHaveURL(`/s/${CODE}`);
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();

    authorizations.length = 0;
    await page.getByRole('button', { name: 'Try again' }).click();

    await expect(
      page.getByText('We could not reach the server.'),
    ).toBeVisible();
    expect(authorizations).toContain(`Bearer ${TOKEN}`);
  });
});
