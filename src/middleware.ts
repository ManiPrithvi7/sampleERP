import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Simplified middleware - will be enhanced with proper auth later
export function middleware(request: NextRequest) {
  // Add any additional middleware logic here
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/modules/:path*",
    "/api/entities/:path*",
    "/api/workflows/:path*",
    "/dashboard/:path*",
  ],
};

