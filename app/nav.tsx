import Link from "next/link";
import { auth, signOut } from "@/auth";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/sources", label: "Sources" },
  { href: "/inbox", label: "Inbox" },
  { href: "/summaries", label: "Summaries" },
  { href: "/articles", label: "Articles" },
  { href: "/videos", label: "Videos" },
  { href: "/settings", label: "Settings" },
];

export default async function Nav() {
  const session = await auth();
  if (!session) return null;

  return (
    <nav className="flex min-h-screen w-56 shrink-0 flex-col border-r border-gray-800 bg-gray-900 px-3 py-6">
      <p className="px-2 text-sm font-semibold text-gray-100">blog-social-publish</p>

      <div className="mt-6 flex flex-1 flex-col gap-1">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-md px-2 py-1.5 text-sm font-medium text-gray-400 hover:bg-gray-800 hover:text-gray-100"
          >
            {link.label}
          </Link>
        ))}
      </div>

      <div className="border-t border-gray-800 pt-3">
        <p className="truncate px-2 text-xs text-gray-500">{session.user?.email}</p>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/login" });
          }}
        >
          <button
            type="submit"
            className="mt-1 w-full rounded-md px-2 py-1.5 text-left text-sm text-gray-500 hover:bg-gray-800 hover:text-gray-200"
          >
            Sign out
          </button>
        </form>
      </div>
    </nav>
  );
}
