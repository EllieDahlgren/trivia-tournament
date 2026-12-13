export type User = { id: number; username: string; isAdmin: boolean }
type UserResponse = { user: User | null }

function csrfToken() {
  return document.cookie.match(/(?:^|; )csrftoken=([^;]+)/)?.[1] ?? ''
}

export async function api(path: string, body?: object): Promise<UserResponse> {
  const res = await fetch(path, body && {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': csrfToken(),
    },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new Error(data?.error ?? 'Something went wrong.')
  return data
}