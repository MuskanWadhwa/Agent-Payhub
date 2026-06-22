import { type NextRequest, NextResponse } from "next/server";

/**
 * Optional BFF proxy: forwards /api/proxy/* to the Express backend's /api/*.
 * Lets the browser avoid CORS and keeps the backend URL server-side. The
 * direct client (`@/lib/api`) talks to NEXT_PUBLIC_API_URL; this route is an
 * alternative for same-origin deployments.
 */
const BACKEND =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:4000";

async function forward(req: NextRequest, path: string[]) {
  const search = req.nextUrl.search;
  const url = `${BACKEND}/api/${path.join("/")}${search}`;

  const init: RequestInit = {
    method: req.method,
    headers: {
      "Content-Type": "application/json",
      ...(req.headers.get("x-payment")
        ? { "X-PAYMENT": req.headers.get("x-payment")! }
        : {}),
    },
    cache: "no-store",
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.text();
  }

  const res = await fetch(url, init);
  const body = await res.text();
  return new NextResponse(body, {
    status: res.status,
    headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
  });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return forward(req, path);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return forward(req, path);
}
