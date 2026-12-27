const API = 'https://api.deadlock-api.com/v1/assets';

export async function requestAsset(path: string): Promise<unknown> {
  const response = await fetch(`${API}/${path}`, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Deadlock API ${path} answered ${response.status}`);
  return response.json();
}
