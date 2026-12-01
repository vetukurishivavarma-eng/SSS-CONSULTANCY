import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";

const creds = z.object({ email: z.string().email(), password: z.string().min(1).max(200) });

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  pages: { signIn: "/admin/login" },
  useSecureCookies: process.env.NODE_ENV === "production",
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const c = creds.safeParse(raw);
        const email = process.env.ADMIN_EMAIL, hash = process.env.ADMIN_PASSWORD_HASH;
        if (!c.success || !email || !hash) return null;
        const okEmail = c.data.email.toLowerCase() === email.toLowerCase();
        const okPw = await bcrypt.compare(c.data.password, hash); // always run to keep timing flat
        return okEmail && okPw ? { id: "admin", email } : null;
      },
    }),
  ],
});

export async function requireAdmin() {
  const s = await auth();
  if (!s?.user) throw new Error("unauthorized");
  return s;
}
