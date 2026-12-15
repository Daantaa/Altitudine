import { guard, read, checkId } from "@/lib/supabase";
import { Reserve } from "@/components/reserve";
import type { Detail } from "@/components/ui";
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
        <p>Rezervările sunt disponibile doar clienților.</p>
      ) : list.length ? (
        <Reserve d={d} points={list} />
      ) : (
        <p>Nu există puncte de ridicare disponibile.</p>
      )}
    </>
  );
}
