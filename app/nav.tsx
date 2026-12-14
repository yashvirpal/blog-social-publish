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
    <nav className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-3">
      <div className="flex items-center gap-5">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="text-sm font-medium text-gray-700 hover:text-gray-900"
          >
            {link.label}
          </Link>
        ))}
      </div>
      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/login" });
        }}
      >
        <button type="submit" className="text-sm text-gray-500 hover:text-gray-900">
          Sign out ({session.user?.email})
        </button>
      </form>
    </nav>
  );
}
