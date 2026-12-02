export function restoreVercelApiPath(requestUrl: string): string {
  const url = new URL(requestUrl, 'http://localhost');
  const apiPath = url.searchParams.get('__apiPath');
  if (apiPath === null) return requestUrl;

  url.searchParams.delete('__apiPath');
  const path = apiPath.replace(/^\/+/, '');
  const query = url.searchParams.toString();
  return `/api/${path}${query ? `?${query}` : ''}`;
}
