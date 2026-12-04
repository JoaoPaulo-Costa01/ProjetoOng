import { handleLocalApiRequest } from './local-db';

export const SLOW_CONNECTION_MESSAGE = 'A conexão está lenta. Tente de novo.';

export async function apiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  return handleLocalApiRequest(input, init);
}
