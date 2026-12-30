import { test as base } from "@playwright/test";

import type { Page, Request } from "@playwright/test";

export { expect } from "@playwright/test";

// The backend sends the current CSRF token as headers on every response (see axiosMainApi).
export const csrfHeaders = {
  "X-CSRF-Name": "csrf",
  "X-CSRF-Value": "e2e-csrf-token",
};

interface MockOptions {
  status?: number;
  body?: unknown;
  headers?: Record<string, string>;
}

/**
 * Every test starts with all `/api/**` calls blocked, so nothing can reach a real
 * backend. Mock the calls a test needs with `mockApi`.
 */
export const test = base.extend({
  page: async ({ page }, provide) => {
    // Match the pathname prefix only: a glob like `**/api/**` would also catch
    // source modules such as `/src/shared/api/axiosMainApi.ts` served by Vite.
    await page.route(
      (url) => url.pathname.startsWith("/api/"),
      (route) => route.abort("blockedbyclient"),
    );
    await provide(page);
  },
});

/** Mocks one endpoint (`path` is relative to `/api/`) and records its requests. */
export const mockApi = async (
  page: Page,
  method: "GET" | "POST",
  path: string,
  { status = 200, body, headers }: MockOptions = {},
): Promise<Request[]> => {
  const requests: Request[] = [];

  await page.route(`**/api/${path}`, async (route) => {
    // `path` never starts with a slash, so this only matches `/api/<path>` (not Vite modules)
    const request = route.request();

    if (request.method() !== method) {
      await route.fallback();

      return;
    }

    requests.push(request);
    await route.fulfill({
      status,
      headers,
      contentType: "application/json",
      body: body === undefined ? "" : JSON.stringify(body),
    });
  });

  return requests;
};
