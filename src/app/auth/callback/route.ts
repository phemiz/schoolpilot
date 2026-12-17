import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const next = requestUrl.searchParams.get("next");
  const destinationPath = next && next.startsWith("/") && !next.startsWith("//") ? next : "/workspace";

  if (!code || !url || !key) {
    return NextResponse.redirect(new URL("/login?error=confirmation", request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    const failed = NextResponse.redirect(new URL("/login?error=confirmation", request.url));
    response.cookies.getAll().forEach(cookie => failed.cookies.set(cookie));
    return failed;
  }

  const destination = NextResponse.redirect(new URL(destinationPath, request.url));
  response.cookies.getAll().forEach(cookie => destination.cookies.set(cookie));
  return destination;
}
