interface ApiOptions {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: object;
}
export const api = async <T extends object>(
  endpoint: string,
  options: ApiOptions
): Promise<T> => {
  const { method, body } = options;

  const url = `${process.env.NEXT_PUBLIC_API_URL}/${endpoint}`;
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status == 401 || res.status == 403) {
    // logout the user
  }
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || `HTTP ${res.status}`);
  }
  return res.json() as T;
};
