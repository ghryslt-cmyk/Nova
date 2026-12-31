import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
export interface Env { DB: D1Database; MEDIA: R2Bucket; ACCESS_TEAM_DOMAIN: string; ACCESS_AUD: string; ADMIN_EMAIL_ALLOWLIST: string }
let remote: JWTVerifyGetKey | undefined;
/** Returns the admin email, or null. Fails closed. `keys` is only passed by tests. */
export async function verifyAccess(req: Request, env: Env, keys?: JWTVerifyGetKey) {
  const token = req.headers.get("Cf-Access-Jwt-Assertion");
  const { ACCESS_TEAM_DOMAIN: issuer, ACCESS_AUD: audience, ADMIN_EMAIL_ALLOWLIST: list } = env;
  if (!token || !issuer || !audience || !list) return null;
  try {
    const key = keys ?? (remote ??= createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`)));
    const { payload } = await jwtVerify(token, key, { issuer, audience, algorithms: ["RS256"], requiredClaims: ["exp", "email"] });
    const email = String(payload.email).toLowerCase();
    return list.toLowerCase().split(",").map(s => s.trim()).includes(email) ? email : null;
  } catch { return null; }
}
export const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
