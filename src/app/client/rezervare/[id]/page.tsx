import { guard, read, checkId } from "@/lib/supabase";
import { Reserve } from "@/components/reserve";
import { CTA, type Detail } from "@/components/ui";
export default async function Page({ params }: Detail) {
  const { db, user } = await guard();
  const id = checkId((await params).id);
  const [item, points] = await Promise.all([
    db
      .from("drones")
      .select("*")
      .eq("id", id)
      .eq("is_active", true)
      .maybeSingle(),
    db
      .from("locations")
      .select("*")
      .eq("is_active", true)
      .eq("is_permitted", true)
      .order("city"),
  ]);
  const d = read(item),
    list = read(points);
  return (
    <>
      <h1>Rezervare · {d.model}</h1>
      {user.role === "admin" ? (
        <p>
          Rezervările sunt disponibile doar clienților. Intră cu un cont de
          client pentru a trimite o cerere.
        </p>
      ) : list.length ? (
        <Reserve d={d} points={list} />
      ) : (
        <div className="panel stack">
          <h3>Momentan nu se pot face rezervări</h3>
          <p>
            Nu există puncte de ridicare disponibile. Vei putea alege intervalul
            când administratorul activează o locație permisă.
          </p>
          <CTA href="/drone">Înapoi la catalog</CTA>
        </div>
      )}
    </>
  );
}
