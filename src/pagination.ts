export interface PaginationParams {
  pageSize?: number;
  pageToken?: string;
  filter?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  nextPageToken: string;
  totalSize: number;
}

export interface Page<T> {
  data: T[];
  nextPageToken: string;
  totalSize: number;
  hasMore: boolean;
}

export type FetchPage<T> = (pageSize: number, pageToken?: string) => Promise<PaginatedResponse<T>>;

export function extractPaginatedItems<T>(
  response: Record<string, unknown>,
  itemsKey: string,
): PaginatedResponse<T> {
  const items = (response[itemsKey] as T[] | undefined) ?? [];
  return {
    data: items,
    nextPageToken: (response['nextPageToken'] as string | undefined) ?? '',
    totalSize: (response['totalSize'] as number | undefined) ?? 0,
  };
}

/**
 * Callback to fetch the next page given a page token.
 */
export type NextPageFn<T> = (pageToken: string) => Promise<PaginatedResponse<T>>;

/**
 * Async-iterate over all items across paginated responses.
 *
 * Overload 1 — pass the first page + a callback for subsequent pages:
 * ```ts
 * const page = await client.automations.list({ ... });
 * for await (const item of autoPaginate(page, (token) => client.automations.list({ ..., pageToken: token }))) {
 *   console.log(item);
 * }
 * ```
 *
 * Overload 2 — pass a FetchPage function (power-user):
 * ```ts
 * for await (const item of autoPaginate((size, token) => client.automations.list({ ..., pageSize: size, pageToken: token }), 50)) {
 *   console.log(item);
 * }
 * ```
 */
export function autoPaginate<T>(
  firstPage: PaginatedResponse<T>,
  nextPageFn: NextPageFn<T>,
): AsyncGenerator<T, void, undefined>;
export function autoPaginate<T>(
  fetchPage: FetchPage<T>,
  pageSize?: number,
): AsyncGenerator<T, void, undefined>;
export async function* autoPaginate<T>(
  firstArg: PaginatedResponse<T> | FetchPage<T>,
  secondArg?: NextPageFn<T> | number,
): AsyncGenerator<T, void, undefined> {
  if (typeof firstArg === 'function') {
    // Overload 2: FetchPage
    const fetchPage = firstArg as FetchPage<T>;
    const pageSize = (secondArg as number | undefined) ?? 50;
    let pageToken: string | undefined;
    do {
      const result = await fetchPage(pageSize, pageToken);
      for (const item of result.data) {
        yield item;
      }
      pageToken = result.nextPageToken || undefined;
    } while (pageToken);
  } else {
    // Overload 1: first page + next callback
    const firstPage = firstArg;
    const nextPageFn = secondArg as NextPageFn<T>;
    for (const item of firstPage.data) {
      yield item;
    }
    let pageToken: string | undefined = firstPage.nextPageToken || undefined;
    while (pageToken) {
      const result = await nextPageFn(pageToken);
      for (const item of result.data) {
        yield item;
      }
      pageToken = result.nextPageToken || undefined;
    }
  }
}

/**
 * Collect all items across paginated responses into a single array.
 *
 * Overload 1 — pass the first page + a callback for subsequent pages:
 * ```ts
 * const page = await client.automations.list({ ... });
 * const all = await collectAll(page, (token) => client.automations.list({ ..., pageToken: token }));
 * ```
 *
 * Overload 2 — pass a FetchPage function (power-user):
 * ```ts
 * const all = await collectAll((size, token) => client.automations.list({ ..., pageSize: size, pageToken: token }), 50, 100);
 * ```
 */
export function collectAll<T>(
  firstPage: PaginatedResponse<T>,
  nextPageFn: NextPageFn<T>,
  limit?: number,
): Promise<{ data: T[]; totalSize: number }>;
export function collectAll<T>(
  fetchPage: FetchPage<T>,
  pageSize?: number,
  limit?: number,
): Promise<{ data: T[]; totalSize: number }>;
export async function collectAll<T>(
  firstArg: PaginatedResponse<T> | FetchPage<T>,
  secondArg?: NextPageFn<T> | number,
  limit = Infinity,
): Promise<{ data: T[]; totalSize: number }> {
  const items: T[] = [];
  let totalSize = 0;

  if (typeof firstArg === 'function') {
    // Overload 2: FetchPage
    const fetchPage = firstArg as FetchPage<T>;
    const pageSize = (secondArg as number | undefined) ?? 50;
    let pageToken: string | undefined;
    do {
      const effectivePageSize = Math.min(pageSize, limit - items.length);
      const result = await fetchPage(effectivePageSize, pageToken);
      items.push(...result.data);
      totalSize = result.totalSize;
      pageToken = result.nextPageToken || undefined;
    } while (pageToken && items.length < limit);
  } else {
    // Overload 1: first page + next callback
    const firstPage = firstArg;
    const nextPageFn = secondArg as NextPageFn<T>;
    items.push(...firstPage.data);
    totalSize = firstPage.totalSize;
    let pageToken: string | undefined = firstPage.nextPageToken || undefined;
    while (pageToken && items.length < limit) {
      const result = await nextPageFn(pageToken);
      items.push(...result.data);
      totalSize = result.totalSize;
      pageToken = result.nextPageToken || undefined;
    }
  }

  return { data: items.slice(0, limit), totalSize };
}
