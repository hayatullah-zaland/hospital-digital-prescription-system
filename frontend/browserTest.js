import { test as base, expect } from '@playwright/test';

// د نورو برخو ازموینې د navbar اتومات لوستل له اصلي database څخه جلا ساتي.
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route('**/api/messages?unread=true', route => route.fulfill({ json: { unreadCount: 0 } }));
    await page.route('**/api/notifications?*', route => {
      const params = new URL(route.request().url()).searchParams;
      if (params.get('limit') === '1') return route.fulfill({ json: { unreadCount: 0 } });
      return route.fallback();
    });
    await use(page);
  },
});

export { expect };
