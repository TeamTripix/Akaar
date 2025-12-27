import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { decrypt } from "@/lib/auth"

export async function middleware(request: NextRequest) {
    const session = request.cookies.get("session")?.value

    if (!session) {
        if (request.nextUrl.pathname.startsWith("/dashboard")) {
            return NextResponse.redirect(new URL("/", request.url))
        }
    } else {
        try {
            await decrypt(session)
            // If user is authenticated and hitting root, redirect to dashboard
            if (request.nextUrl.pathname === "/") {
                return NextResponse.redirect(new URL("/dashboard", request.url))
            }
        } catch (error) {
            // Invalid session
            if (request.nextUrl.pathname.startsWith("/dashboard")) {
                return NextResponse.redirect(new URL("/", request.url))
            }
        }
    }

    return NextResponse.next()
}

export const config = {
    matcher: ["/dashboard/:path*", "/"],
}
