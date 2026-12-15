import Link from "next/link";
import { guard, read, checkId } from "@/lib/supabase";
import { Notice } from "@/components/ui";
import { Personal, Submit } from "@/components/forms";
import { edit } from "./booking";
export async function Profile({ id, msg }: { id?: string; msg?: string }) {
  const { user, db } = await guard(!!id);
  const who = id
    ? read(
        await db
          .from("profiles")
          .select("*")
          .eq("role", "customer")
          .eq("id", checkId(id))
          .maybeSingle(),
      )
    : user;
  return (
    <>
      <h1>{id ? "Datele clientului" : "Profilul meu"}</h1>
      <Notice msg={msg} />
      <form action={edit.bind(null, who.id)} className="panel stack">
        {!id && (
          <p>
            {user.email} · <Link href="/parola-noua">Schimbă parola</Link>
          </p>
        )}
        <Personal user={who} />
        <Submit confirm="Salvezi modificările?">Salvează</Submit>
      </form>
    </>
  );
}
