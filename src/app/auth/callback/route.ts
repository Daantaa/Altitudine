import { NextResponse, type NextRequest } from "next/server";
import { client, ready } from "@/lib/supabase";
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const reset = req.nextUrl.searchParams.get("reset") === "1";
  if (
    ready &&
    code &&
    !(await (await client()).auth.exchangeCodeForSession(code)).error
  )
    return NextResponse.redirect(
      new URL(reset ? "/parola-noua" : "/client", req.url),
    );
  return NextResponse.redirect(new URL("/autentificare?msg=callback", req.url));
}
