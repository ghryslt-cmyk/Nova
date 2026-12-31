import { useEffect, useState } from "react";
export async function api(path: string, init?: RequestInit) {
  const r = await fetch(`/api/${path}`, init);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d as { error?: string }).error ?? "Request failed");
  return d as any;
}
export function useApi(path: string) {
  const [s, set] = useState<{ data?: any; error?: string }>({});
  const load = () => api(path).then(data => set({ data }), e => set({ error: e.message }));
  useEffect(() => { set({}); load(); }, [path]);
  return { ...s, load };
}
