import { expect, test } from '@playwright/test';

const initialState = () => ({
  tasks: [{
    id: 1,
    title: 'Review Cloud release',
    status: 'To-Do',
    priority: 'High',
    user: 'Kai',
    deadline: '2027-01-10',
    tickets: 3,
    tags: ['Work'],
    createdAt: '2026-12-17T00:00:00.000Z',
    description: '',
    remarks: '',
    work: [],
  }],
  tags: ['Work'],
  priorities: ['Low', 'Medium', 'High'],
  filterByTags: [],
});

async function mockCloud(page) {
  let state = initialState();
  const writes = [];
  await page.route('**/api/tod/state', async route => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ json: state });
      return;
    }
    state = JSON.parse(route.request().postData() || '{}');
    writes.push(state);
    await route.fulfill({ status: 204 });
  });
  return writes;
}

test('Cloud dashboard exposes board/list and task allocation metadata', async ({ page }) => {
  await mockCloud(page);
  await page.goto('/');
  await expect(page.getByRole('group', { name: 'Layout' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Board', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Review Cloud release' })).toContainText('High');
  await expect(page.getByRole('button', { name: 'Review Cloud release' })).toContainText('Jan 10');
  await expect(page.getByRole('button', { name: 'Review Cloud release' })).toContainText('0 / 3 tickets');
});

test('Cloud task stage action saves task details through the existing API', async ({ page }) => {
  const writes = await mockCloud(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Review Cloud release' }).click();
  const editor = page.getByRole('dialog', { name: 'Review Cloud release' });
  await editor.getByRole('button', { name: 'In Progress' }).click();
  await expect.poll(() => writes.length).toBeGreaterThan(0);
  expect(writes.at(-1).tasks[0]).toMatchObject({
    id: 1,
    title: 'Review Cloud release',
    status: 'In Progress',
    priority: 'High',
    user: 'Kai',
    deadline: '2027-01-10',
    tickets: 3,
  });
});

test('Cloud layout stays within a narrow mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await mockCloud(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Review Cloud release' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
