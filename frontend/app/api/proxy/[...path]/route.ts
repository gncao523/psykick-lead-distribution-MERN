import { NextRequest, NextResponse } from 'next/server';

/**
 * Catch-all proxy: the browser always talks to this same-origin endpoint, and
 * the Next.js server forwards the request to the INTERNAL backend (which is not
 * publicly exposed on the VPS).
 *
 * It also propagates the real visitor IP via `X-Forwarded-For` so the backend
 * can capture it on public form submissions, and passes through the
 * Authorization header for authenticated admin calls.
 */

const BACKEND = (process.env.BACKEND_INTERNAL_URL ?? 'http://127.0.0.1:4000').replace(/\/$/, '');

export const dynamic = 'force-dynamic';

function clientIp(req: NextRequest): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return req.headers.get('x-real-ip') ?? '';
}

async function forward(req: NextRequest, path: string[]) {
  const search = req.nextUrl.search;
  const target = `${BACKEND}/api/${path.join('/')}${search}`;

  const headers = new Headers();
  const contentType = req.headers.get('content-type');
  if (contentType) headers.set('content-type', contentType);
  const auth = req.headers.get('authorization');
  if (auth) headers.set('authorization', auth);

  const ip = clientIp(req);
  if (ip) headers.set('x-forwarded-for', ip);

  const hasBody = !['GET', 'HEAD'].includes(req.method);
  const body = hasBody ? await req.text() : undefined;

  let res: Response;
  try {
    res = await fetch(target, { method: req.method, headers, body, cache: 'no-store' });
  } catch {
    return NextResponse.json(
      { error: 'Backend service is unavailable.' },
      { status: 502 },
    );
  }

  const text = await res.text();
  const responseType = res.headers.get('content-type') ?? 'application/json';
  return new NextResponse(text, {
    status: res.status,
    headers: { 'content-type': responseType },
  });
}

type Ctx = { params: { path: string[] } };

export const GET = (req: NextRequest, { params }: Ctx) => forward(req, params.path);
export const POST = (req: NextRequest, { params }: Ctx) => forward(req, params.path);
export const PUT = (req: NextRequest, { params }: Ctx) => forward(req, params.path);
export const PATCH = (req: NextRequest, { params }: Ctx) => forward(req, params.path);
export const DELETE = (req: NextRequest, { params }: Ctx) => forward(req, params.path);
