import { Validation } from "@/components/validation";
import "@fontsource-variable/manrope";
import "./style.css";
import { Drone, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { viewer } from "@/lib/supabase";
import { auth } from "@/features/auth";
import { CTA } from "@/components/ui";
import MenuToggle from "@/components/menu";
export const metadata = {
  title: "Altitudine · Închirieri de drone în Moldova",
  description:
    "Alege o dronă, verifică intervalul și trimite cererea de închiriere.",
};
function Brand() {
  return (
    <Link className="brand" href="/">
      <Drone size={34} />
      Altitudine
    </Link>
  );
}
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await viewer();
  const nav = (
    <>
      <Link href="/">Acasă</Link>
      <Link href="/drone">Drone</Link>
      <Link href="/#pasi">Cum funcționează</Link>
      <Link href="/#despre">Despre noi</Link>
      <Link href="/#faq">Întrebări frecvente</Link>
    </>
  );
  const account = user ? (
    <>
      {user.role === "admin" && <Link href="/admin">Administrare</Link>}
      <Link href="/client">Contul meu</Link>
      <form action={auth.bind(null, "iesire")}>
        <button>Ieșire</button>
      </form>
    </>
  ) : (
    <>
      <Link href="/autentificare">Autentificare</Link>
      <Link href="/inregistrare">Înregistrare</Link>
    </>
  );
  return (
    <html lang="ro-MD">
      <body>
        <Validation />
        <a href="#continut" className="skip">
          Salt la conținut
        </a>
        <header>
          <div className="wrap bar">
            <Brand />
            <nav>{nav}</nav>
            <div className="account">{account}</div>
            <CTA href="/drone">
              Rezervă o dronă <ArrowUpRight size={16} />
            </CTA>
            <MenuToggle>
              {nav}
              {account}
            </MenuToggle>
          </div>
        </header>
        <main id="continut">{children}</main>
        <footer>
          <div className="wrap stack">
            <div className="row between">
              <Brand />
              <div className="row">{nav}</div>
            </div>
            <div className="row between">
              <span>Închirieri de drone · Republica Moldova</span>
              {process.env.CONTACT_EMAIL && (
                <a href={"mailto:" + process.env.CONTACT_EMAIL}>
                  {process.env.CONTACT_EMAIL}
                </a>
              )}
              <a href="https://commons.wikimedia.org/wiki/File:DJI_phantom_Drone.jpg">
                Fotografie de TheSachuHopes
              </a>
              <a href="https://creativecommons.org/licenses/by-sa/4.0/">
                CC BY-SA 4.0
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
