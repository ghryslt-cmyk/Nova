import { json, type Env } from "../../_lib/auth";
import { TABLES } from "../../../shared/tables";
const sniff = (b: Uint8Array) =>
  b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? "png" :
  b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? "jpeg" :
  String.fromCharCode(...b.slice(0, 4), ...b.slice(8, 12)) === "RIFFWEBP" ? "webp" : null;
export const onRequest: PagesFunction<Env> = async ({ request, env, params }) => {
  const [table, id] = params.path as string[];
  const method = request.method;
  try {
    if (table === "media" && method === "POST") {
      if (Number(request.headers.get("Content-Length")) > 5_000_000) return json({ error: "Max 5 MB" }, 413);
      const bytes = new Uint8Array(await request.arrayBuffer());
      const type = sniff(bytes);
      if (!type || bytes.length > 5_000_000) return json({ error: "PNG, JPEG or WebP up to 5 MB only" }, 400);
      const key = `${crypto.randomUUID()}.${type}`;
      await env.MEDIA.put(key, bytes, { httpMetadata: { contentType: `image/${type}` } });
      return json({ url: `/api/media/${key}` }, 201);
    }
    if (!Object.hasOwn(TABLES, table)) return json({ error: "Not found" }, 404);
    if (method === "GET") return json((await env.DB.prepare(`SELECT * FROM ${table} ORDER BY id DESC LIMIT 200`).all()).results);
    if (method === "DELETE" && id) { await env.DB.prepare(`DELETE FROM ${table} WHERE id=?`).bind(id).run(); return json({ ok: true }); }
    const body = (await request.json()) as Record<string, unknown>;
    const cols = TABLES[table].filter(c => c in body);
    if (!cols.length || (method !== "POST" && !(method === "PUT" && id))) return json({ error: "Invalid request" }, 400);
    const vals = cols.map(c => (body[c] == null || (body[c] === "" && c !== "value") ? null : String(body[c])));
    const sql = method === "POST"
      ? `INSERT INTO ${table}(${cols}) VALUES(${cols.map(() => "?")})`
      : `UPDATE ${table} SET ${cols.map(c => `${c}=?`)} WHERE id=?`;
    await env.DB.prepare(sql).bind(...vals, ...(method === "PUT" ? [id] : [])).run();
    return json({ ok: true });
  } catch { return json({ error: "Could not save. Check required fields and ID numbers." }, 400); }
};
