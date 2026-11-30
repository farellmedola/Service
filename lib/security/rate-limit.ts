import "server-only";

import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";

type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

// Uses an atomic PostgreSQL upsert, so limits are shared across serverless instances.
// Vercel supplies x-real-ip. On other hosts, configure a trusted proxy that overwrites
// x-real-ip or x-forwarded-for; never trust client-provided forwarding headers directly.
export async function enforceRateLimit(
  request: NextRequest,
  scope: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const address =
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  const key = createHash("sha256").update(`${scope}:${address}`).digest("hex");
  const now = new Date();
  const resetBefore = new Date(now.getTime() - windowMs);
  const expiresAt = new Date(now.getTime() + windowMs);

  const rows = await db.$queryRaw<Array<{ count: number; windowStart: Date }>>`
    INSERT INTO "RateLimitBucket" ("key", "count", "windowStart", "expiresAt")
    VALUES (${key}, 1, ${now}, ${expiresAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "RateLimitBucket"."windowStart" <= ${resetBefore} THEN 1
        ELSE "RateLimitBucket"."count" + 1
      END,
      "windowStart" = CASE
        WHEN "RateLimitBucket"."windowStart" <= ${resetBefore} THEN ${now}
        ELSE "RateLimitBucket"."windowStart"
      END,
      "expiresAt" = ${expiresAt}
    RETURNING "count", "windowStart"
  `;

  const bucket = rows[0];
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((new Date(bucket.windowStart).getTime() + windowMs - Date.now()) / 1000),
  );
  return { allowed: bucket.count <= limit, retryAfterSeconds };
}
