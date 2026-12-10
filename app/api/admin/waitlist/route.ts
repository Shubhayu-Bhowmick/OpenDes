import { timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { listWaitlist } from "@/lib/db/waitlist";

/*
  Private export of the waitlist as CSV (or JSON with ?format=json).
  Set ADMIN_TOKEN to a long random value, then:
    curl -H "Authorization: Bearer $ADMIN_TOKEN" https://<your domain>/api/admin/waitlist > waitlist.csv
  Without ADMIN_TOKEN set, the route doesn't exist (404).
*/

function authorised(request: Request) {
  const expected = process.env.ADMIN_TOKEN ?? "";
  if (expected.length < 16) return null;
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const csvCell = (value: string | undefined) => {
  const text = (value ?? "").replace(/\r?\n/g, " ");
  // Quote everything; neutralise spreadsheet formulas.
  return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
};

export async function GET(request: Request) {
  // Always run per request: never prerender or cache this route.
  await connection();
  const ok = authorised(request);
  if (ok === null) return new Response("Not found", { status: 404 });
  if (!ok) return new Response("Unauthorised", { status: 401 });

  const rows = await listWaitlist();
  const headers = { "Cache-Control": "no-store" };
  if (new URL(request.url).searchParams.get("format") === "json") {
    return Response.json({ count: rows.length, rows }, { headers });
  }
  const lines = [
    "email,created_at,country,source,language,prompt",
    ...rows.map((r) => [r.email, r.createdAt, r.country, r.source, r.language, r.prompt].map(csvCell).join(",")),
  ];
  return new Response(lines.join("\n"), {
    headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="waitlist.csv"' },
  });
}
