import Link from "next/link";
import { Notice } from "@/components/ui";
import { Personal, Submit } from "@/components/forms";
import { auth } from "./auth";
import { ready } from "@/lib/supabase";
const titles = {
  autentificare: "Autentificare",
  inregistrare: "Creează un cont",
  "recuperare-parola": "Recuperarea parolei",
  "parola-noua": "Parolă nouă",
};
export function Access({
  mode,
  msg,
  drone,
}: {
  drone?: string;
  mode: keyof typeof titles;
  msg?: string;
}) {
  const login = mode === "autentificare",
    forgot = mode === "recuperare-parola";
  return (
    <section className="wrap narrow">
      <form className="panel stack" action={auth.bind(null, mode)}>
        {drone && <input type="hidden" name="drone" value={drone} />}
        <h1>{titles[mode]}</h1>
        <Notice msg={msg || (!ready ? "setup" : "")} />
        {mode === "inregistrare" && <Personal />}
        {mode !== "parola-noua" && (
          <label>
            Adresă de e-mail
            <input required name="email" type="email" autoComplete="email" />
          </label>
        )}
        {!forgot && (
          <label>
            Parolă
            <input
              required
              type="password"
              name="password"
              minLength={login ? 1 : 8}
              maxLength={128}
              autoComplete={login ? "current-password" : "new-password"}
            />
            {!login && <small>Cel puțin 8 caractere.</small>}
          </label>
        )}
        <Submit disabled={!ready}>
          {login
            ? "Intră în cont"
            : forgot
              ? "Trimite linkul"
              : mode === "inregistrare"
                ? "Înregistrare"
                : "Salvează parola"}
        </Submit>
        {login ? (
          <div className="row">
            <Link href="/recuperare-parola">Ai uitat parola?</Link>
            <Link href="/inregistrare">Creează un cont</Link>
          </div>
        ) : (
          <Link href="/autentificare">Autentificare</Link>
        )}
      </form>
    </section>
  );
}
