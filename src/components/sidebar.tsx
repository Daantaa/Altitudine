"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
export function Sidebar({ admin }: { admin: boolean }) {
  const root = admin ? "/admin" : "/client";
  const path = usePathname();
  const links = admin
    ? {
        "": "Panou general",
        "/drone": "Drone",
        "/locatii": "Locații",
        "/clienti": "Clienți",
        "/inchirieri": "Închirieri",
      }
    : {
        "": "Prezentare generală",
        "/inchirieri": "Închirierile mele",
        "/profil": "Profil",
      };
  return (
    <aside aria-label="Navigare cont">
      {Object.entries(links).map(([part, label]) => (
        <Link
          key={part}
          aria-current={
            path === root + part || (part && path.startsWith(root + part + "/"))
              ? "page"
              : undefined
          }
          href={root + part}
        >
          {label}
        </Link>
      ))}
    </aside>
  );
}
