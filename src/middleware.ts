import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/login",
  },
});

export const config = {
  matcher: [
    "/",
    "/clients/:path*",
    "/appointments/:path*",
    "/payments/:path*",
    "/campaigns/:path*",
    "/reports/:path*",
  ],
};
