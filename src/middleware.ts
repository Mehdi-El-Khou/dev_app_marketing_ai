import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

/**
 * Middleware de protection des routes :
 * - Pages publiques : accueil "/", "/login", "/register"
 * - API publique : "/api/auth"
 * - Tout le reste exige une session valide (signature HMAC + expiration vérifiées).
 */
const PUBLIC_PAGES = new Set(["/", "/login", "/register"]);
const AUTH_PAGES = new Set(["/login", "/register"]);

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const userId = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  // Un utilisateur déjà connecté n'a rien à faire sur /login ou /register
  if (userId && AUTH_PAGES.has(pathname)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (PUBLIC_PAGES.has(pathname) || pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  if (!userId) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Session expirée ou invalide. Veuillez vous reconnecter." },
        { status: 401 }
      );
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  // Exclut les fichiers statiques et internes de Next.js
  matcher: ["/((?!_next/static|_next/image|favicon.ico|generated/|.*\\.(?:png|jpg|jpeg|svg|webp|ico|woff2?)$).*)"],
};
