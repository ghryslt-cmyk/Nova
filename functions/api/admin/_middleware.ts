import { verifyAccess, json, type Env } from "../../_lib/auth";
export const onRequest: PagesFunction<Env> = async ({ request, env, next }) => {
  if (!(await verifyAccess(request, env))) return json({ error: "Forbidden" }, 403);
  if (request.method !== "GET" && request.headers.get("Origin") !== new URL(request.url).origin) return json({ error: "Bad origin" }, 403);
  return next();
};
