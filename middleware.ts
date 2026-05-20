import { withAuth } from 'next-auth/middleware';

export default withAuth({
  callbacks: {
    authorized({ token }) {
      // Require both a token and a verified email
      return !!token && !!token.emailVerified;
    },
  },
});

export const config = {
  matcher: ['/dashboard/:path*'],
};
