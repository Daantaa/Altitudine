import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { guard } from "@/lib/supabase";
import { Submit } from "@/components/forms";
import { state, publish } from "./catalog";

const messages: Record<string, string> = {
  conflict: "Un model a fost redenumit. Verifică denumirile înainte de import.",
  fleet: "Nu am putut salva dronele. Verifică drepturile de administrator.",
  file: "Verifică imaginile PNG din supabase/catalog-demo/images.",
  storage:
    "Nu am putut încărca imaginile. Verifică spațiul drone-images și permisiunile din Supabase.",
  gallery: "Verifică tabela drone_images și reia importul.",
  error:
    "Importul a fost întrerupt. Verifică fișierele și conexiunea, apoi reia importul.",
  done: "Toate cele 10 drone sunt active și au imagini.",
};

async function runImport() {
  "use server";
  if (process.env.NODE_ENV !== "development") notFound();
  const { db } = await guard(true);
  const result = await publish(db).catch(() => "error");
  revalidatePath("/", "layout");
  redirect("/admin/import-catalog?result=" + result);
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ result?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { db } = await guard(true);
  const rows = await state(db);
  const { result } = await searchParams;
  const done = rows.filter((x) => x.active && x.linked && !x.conflict).length;
  const conflict = rows.some((x) => x.conflict);
  return (
    <>
      <p className="kicker">Doar pentru testare</p>
      <h1>Catalog demonstrativ</h1>
      <p>
        Importul activează cele 10 modele fictive și publică imaginile generate
        cu IA. Tarifele și fotografiile existente se păstrează. Poți relua
        importul fără a crea duplicate.
      </p>
      <strong>{done} din 10 modele active cu imagine asociată</strong>
      {result &&
        Object.hasOwn(messages, result) &&
        (result !== "done" || done === 10) && (
          <p role="status" className="notice">
            {messages[result]}
          </p>
        )}
      {conflict ? (
        <p role="alert">{messages.conflict}</p>
      ) : (
        <form action={runImport}>
          <Submit>
            {done === 10
              ? "Verifică și repară imaginile"
              : "Importă și activează cele 10 drone"}
          </Submit>
        </form>
      )}
      <div className="row">
        <Link href="/drone">Vezi catalogul →</Link>
        <Link href="/admin/drone">Administrare drone</Link>
      </div>
      <div className="panel stack">
        {rows.map(({ item, active, linked, conflict }) => (
          <div className="row between" key={item.id}>
            <strong>{item.model}</strong>
            <span>
              {conflict
                ? "Denumire modificată"
                : active
                  ? "Activă"
                  : "Inactivă"}{" "}
              · {linked ? "Imagine asociată" : "Fără imagine demo"}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}
