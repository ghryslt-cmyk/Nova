import { expect, test } from "vitest";
import { generateKeyPair, SignJWT } from "jose";
import { verifyAccess, type Env } from "../functions/_lib/auth";
const env = { ACCESS_TEAM_DOMAIN: "https://t.cloudflareaccess.com", ACCESS_AUD: "aud", ADMIN_EMAIL_ALLOWLIST: "owner@example.com" } as Env;
test("Access JWT verification", async () => {
  const good = await generateKeyPair("RS256"), bad = await generateKeyPair("RS256");
  const run = async (o: { iss?: string; aud?: string; exp?: string; email?: string; key?: typeof good } = {}) => {
    const t = await new SignJWT({ email: o.email ?? "owner@example.com" }).setProtectedHeader({ alg: "RS256" }).setIssuer(o.iss ?? env.ACCESS_TEAM_DOMAIN).setAudience(o.aud ?? "aud").setExpirationTime(o.exp ?? "5m").sign((o.key ?? good).privateKey);
    return verifyAccess(new Request("https://x", { headers: { "Cf-Access-Jwt-Assertion": t } }), env, async () => good.publicKey);
  };
  expect(await run()).toBe("owner@example.com");
  for (const o of [{ iss: "https://evil" }, { aud: "no" }, { exp: "-1m" }, { email: "x@example.com" }, { key: bad }]) expect(await run(o)).toBeNull();
  expect(await verifyAccess(new Request("https://x"), env)).toBeNull();
});
