export const SLOW_CONNECTION_MESSAGE = 'A conexão está lenta. Tente de novo.';
const API_TIMEOUT_MS = 15_000;

export async function apiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const signal = AbortSignal.timeout(API_TIMEOUT_MS);

  try {
    return await fetch(input, {
      ...init,
      signal,
    });
  } catch (error) {
    if (
      signal.aborted ||
      error instanceof TypeError ||
      (error instanceof DOMException && error.name === 'AbortError')
    ) {
      throw new Error(SLOW_CONNECTION_MESSAGE);
    }
    throw error;
  }
}
