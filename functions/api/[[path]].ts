import { json, type Env } from "../_lib/auth";
export const onRequest: PagesFunction<Env> = async ({ request, env, params }) => {
  const [area, id] = params.path as string[];
  const url = new URL(request.url);
  const all = async (sql: string, ...v: unknown[]) => (await env.DB.prepare(sql).bind(...v).all()).results;
  const list = "SELECT p.*, (SELECT MIN(price) FROM packages WHERE product_id=p.id) AS price FROM products p WHERE published=1";
  if (request.method === "POST" && area === "submissions") {
    if (request.headers.get("Origin") !== url.origin) return json({ error: "Bad origin" }, 403);
    const b = (await request.json().catch(() => null)) as Record<string, string> | null;
    const f = (k: string, max = 200) => String(b?.[k] ?? "").trim().slice(0, max);
    if (!b || f("website") || !f("name") || !f("contact") || !f("message") || !["inquiry", "collaboration"].includes(f("kind")))
      return json({ error: "Fill in name, contact and description." }, 400);
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(request.headers.get("CF-Connecting-IP") ?? "")))).map(x => x.toString(16).padStart(2, "0")).join("");
    const recent = await all("SELECT id FROM submissions WHERE ip_hash=? AND created_at > datetime('now','-1 hour')", hash);
    if (recent.length >= 5) return json({ error: "Too many messages. Try again in an hour." }, 429);
    await env.DB.prepare("INSERT INTO submissions(kind,name,contact,category,portfolio_url,message,ip_hash) VALUES(?,?,?,?,?,?,?)")
      .bind(f("kind"), f("name"), f("contact"), f("category"), f("portfolio_url", 500), f("message", 3000), hash).run();
    return json({ ok: true }, 201);
  }
  if (request.method !== "GET") return json({ error: "Not allowed" }, 405);
  if (area === "media" && id) {
    const o = await env.MEDIA.get(id);
    return o ? new Response(o.body, { headers: { "Content-Type": o.httpMetadata?.contentType ?? "", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=86400" } }) : json({ error: "Not found" }, 404);
  }
  if (area === "categories") return json(await all("SELECT id,name FROM categories ORDER BY sort_order"));
  if (area === "settings") return json(Object.fromEntries((await all("SELECT key,value FROM settings")).map(r => [r.key, r.value])));
  if (area === "products" && id) {
    const [p] = await all(`${list} AND id=?`, id);
    return p ? json({ ...p, packages: await all("SELECT * FROM packages WHERE product_id=? ORDER BY sort_order", id) }) : json({ error: "Not found" }, 404);
  }
  if (area === "products") return json(await all(`${list} ORDER BY featured DESC, sort_order LIMIT 100`));
  if (area === "pc_builds" || area === "services" || area === "portfolio") return json(await all(`SELECT * FROM ${area} WHERE published=1 ORDER BY sort_order LIMIT 100`));
  return json({ error: "Not found" }, 404);
};
