import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const response = NextResponse.redirect(new URL("/login", request.url), 303);
  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookies) {
          cookies.forEach((cookie) => request.cookies.set(cookie.name, cookie.value));
          cookies.forEach((cookie) => response.cookies.set(cookie.name, cookie.value, cookie.options));
        },
      },
    });
    await supabase.auth.signOut();
  }
  return response;
}
