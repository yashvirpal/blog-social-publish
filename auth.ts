import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!email || !password) return null;

        const adminEmail = process.env.ADMIN_EMAIL;
        const adminPasswordHashB64 = process.env.ADMIN_PASSWORD_HASH_B64;
        if (!adminEmail || !adminPasswordHashB64) return null;

        if (email.toLowerCase() !== adminEmail.toLowerCase()) return null;
        const adminPasswordHash = Buffer.from(adminPasswordHashB64, "base64").toString("utf8");
        const valid = await bcrypt.compare(password, adminPasswordHash);
        if (!valid) return null;

        return { id: "admin", email: adminEmail };
      },
    }),
  ],
});
