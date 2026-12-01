import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";

export const metadata = { title: "Admin login", robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  async function login(fd: FormData) {
    "use server";
    try {
      await signIn("credentials", { email: fd.get("email"), password: fd.get("password"), redirectTo: "/admin" });
    } catch (err) {
      if (err instanceof AuthError) redirect("/admin/login?e=1");
      throw err;
    }
  }
  return (
    <main id="main" className="min-h-screen grid place-items-center px-5">
      <form action={login} className="card p-8 w-full max-w-sm grid gap-4">
        <h1 className="text-2xl font-bold">Admin</h1>
        <label className="text-sm">Email<input name="email" type="email" required autoComplete="username" className="field mt-1" /></label>
        <label className="text-sm">Password<input name="password" type="password" required autoComplete="current-password" className="field mt-1" /></label>
        {e && <p role="alert" className="text-sm text-red-600 dark:text-red-400">Invalid email or password.</p>}
        <button className="btn btn-primary justify-center">Sign in</button>
      </form>
    </main>
  );
}
