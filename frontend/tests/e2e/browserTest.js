import { test as base, expect } from '@playwright/test';

// د پراخو API څارونکو ازموینو لپاره د ګډ navbar او session معلومې غوښتنې.
export function isWorkspaceBackgroundRequest(request) {
  const url = new URL(request.url());
  if (request.method() === 'POST' && ['/api/auth/activity', '/api/messages/presence'].includes(url.pathname)) return true;
  if (request.method() !== 'GET') return false;
  if (url.pathname === '/api/settings/branding' && !url.search) return true;
  if (url.pathname === '/api/chatbot/status' && !url.search) return true;
  if (url.pathname === '/api/messages/updates') return !url.search || /^\?after=[a-f\d]{24}$/i.test(url.search);
  return url.pathname === '/api/messages' && url.search === '?unread=true';
}

// د نورو برخو ازموینې د navbar اتومات لوستل له اصلي database څخه جلا ساتي.
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route('**/api/settings/branding', route => route.fulfill({ json: { branding: { hospitalName: '', logo: '' } } }));
    await page.route('**/api/chatbot/status', route => route.fulfill({ json: { enabled: false } }));
    await page.route('**/api/auth/activity', route => {
      const token = route.request().headers().authorization?.replace('Bearer ', '') || 'fictional-token';
      return route.fulfill({ json: { token, session: { id: token, lastActivityAt: new Date(Date.now() - (route.request().postDataJSON()?.idleForMs || 0)).toISOString() } } });
    });
    await page.route('**/api/messages/presence', route => route.fulfill({ json: {} }));
    await page.route('**/api/messages?unread=true', route => route.fulfill({ json: { unreadCount: 0 } }));
    await page.route('**/api/messages/updates*', route => route.fulfill({ json: { unreadCount: 0, messages: [], cursor: '000000000000000000000000' } }));
    await page.route('**/api/notifications?*', route => {
      const params = new URL(route.request().url()).searchParams;
      if (params.get('limit') === '1') return route.fulfill({ json: { unreadCount: 0 } });
      return route.fallback();
    });
    await use(page);
  },
});

export { expect };
