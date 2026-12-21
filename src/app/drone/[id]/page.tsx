import { Photo, photos, Specs } from "@/features/catalog";
import { client, read, ready, checkId, viewer } from "@/lib/supabase";
import { CTA, type Detail } from "@/components/ui";
import { money } from "@/lib/domain";
import Link from "next/link";
import { notFound } from "next/navigation";
export default async function Page({ params, searchParams }: Detail) {
  const id = checkId((await params).id);
  if (!ready) notFound();
  const db = await client();
  const [item, images, p, user] = await Promise.all([
    db
      .from("drones")
      .select("*")
      .eq("is_active", true)
      .eq("id", id)
      .maybeSingle(),
    photos([id]),
    searchParams,
    viewer(),
  ]);
  const d = read(item);
  return (
    <section className="wrap blockSpace split">
      <div className="stack">
        <Photo hero item={images.find((i) => i.id === p.foto) || images[0]} />
        <div className="row">
          {images.map((i) => (
            <Link
              className="thumb"
              scroll={false}
              key={i.id}
              href={"?foto=" + i.id}
            >
              <Photo item={i} />
            </Link>
          ))}
        </div>
      </div>
      <div className="stack">
        <Link href="/drone">← Toate dronele</Link>
        <p className="kicker">{d.category}</p>
        <h1>{d.model}</h1>
        <Specs d={d} />
        <p>{d.description}</p>
        <h3>{money(d.hourly_price_mdl)}/oră</h3>
        {user?.role === "admin" ? (
          <>
            <CTA href={"/admin/drone/" + id}>Editează drona</CTA>
            <p>
              Pentru a trimite o cerere, autentifică-te cu un cont de client.
            </p>
          </>
        ) : (
          <CTA
            href={
              user ? "/client/rezervare/" + id : "/autentificare?drone=" + id
            }
          >
            Rezervă această dronă
          </CTA>
        )}
      </div>
    </section>
  );
}
