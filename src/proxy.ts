import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (
    url &&
    key &&
    req.cookies.getAll().some((c) => c.name.startsWith("sb-"))
  ) {
    const db = createServerClient(url, key, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll(items, headers) {
          items.forEach((c) => req.cookies.set(c.name, c.value));
          res = NextResponse.next({ request: req });
          items.forEach((c) => res.cookies.set(c.name, c.value, c.options));
          Object.entries(headers || {}).forEach(([k, v]) =>
            res.headers.set(k, v),
          );
        },
      },
    });
    await db.auth.getClaims();
    res.headers.set("Cache-Control", "private, no-store");
  }
  return res;
}
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|flight.jpg).*)"],
};
