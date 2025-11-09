export async function postJSON(path: string, data: any, init?: RequestInit) {
  const url = path.startsWith('/api') ? path : `/api${path}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    ...(init || {})
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getJSON(path: string, init?: RequestInit) {
  const url = path.startsWith('/api') ? path : `/api${path}`;
  const res = await fetch(url, { ...(init || {}) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
