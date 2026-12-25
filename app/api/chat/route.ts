export async function POST(request: Request): Promise<Response> {
  const url = new URL('/api/agent/chat', request.url);
  return fetch(url, {
    method: 'POST',
    headers: request.headers,
    body: await request.text(),
  });
}
