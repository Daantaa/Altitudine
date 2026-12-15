import Link from "next/link";
import { guard } from "@/lib/supabase";
import { Sidebar } from "@/components/sidebar";
import { auth } from "./auth";
export async function Shell({
  admin,
  children,
}: {
  admin: boolean;
  children: React.ReactNode;
}) {
  const { user } = await guard(admin);
  return (
    <div className="wrap shell">
      <Sidebar admin={admin} />
      <section className="stack">
        <div className="row between">
          <div>
            <Link href="/">Acasă</Link> /{" "}
            <Link href={admin ? "/admin" : "/client"}>
              {admin ? "Administrare" : "Contul meu"}
            </Link>
          </div>
          <details>
            <summary>{user.first_name}</summary>
            <Link href="/client/profil">Profil</Link>
            <form action={auth.bind(null, "iesire")}>
              <button>Ieșire</button>
            </form>
          </details>
        </div>
        {children}
      </section>
    </div>
  );
}
