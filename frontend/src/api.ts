export type User = { id: number; username: string; isAdmin: boolean }
type UserResponse = { user: User | null }

function csrfToken() {
  return document.cookie.match(/(?:^|; )csrftoken=([^;]+)/)?.[1] ?? ''
}

export async function request<T>(path: string, method = 'GET', body?: object): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrfToken() },
    body: body && JSON.stringify(body),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new Error(data?.error ?? 'Something went wrong.')
  return data
}

export function api(path: string, body?: object) {
  return request<UserResponse>(path, body ? 'POST' : 'GET', body)
}