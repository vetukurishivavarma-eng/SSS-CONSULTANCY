import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";

export const metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await auth();
  if (!s?.user) redirect("/admin/login");
  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--line)]">
        <nav className="mx-auto max-w-6xl px-5 h-14 flex items-center gap-6 text-sm">
          <span className="font-bold">SSS Admin</span>
          <Link href="/admin">Projects</Link>
          <Link href="/admin/enquiries">Enquiries</Link>
          <Link href="/" className="ml-auto muted">View site</Link>
          <form action={async () => { "use server"; await signOut({ redirectTo: "/admin/login" }); }}><button className="underline">Sign out</button></form>
        </nav>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-5 py-10">{children}</main>
    </div>
  );
}
