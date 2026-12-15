import { guard, read } from "@/lib/supabase";
import { CTA } from "@/components/ui";
import { RentalTable } from "@/features/rentals";
import Link from "next/link";
export default async function Page() {
  const { user, db } = await guard();
  const groups = [
    ["În desfășurare", ["active"]],
    ["În așteptare", ["pending"]],
    ["Confirmate", ["confirmed"]],
    ["Istoric", ["completed", "cancelled", "rejected"]],
  ] as const;
  const data = await Promise.all(
    groups.map(([, list], i) =>
      db
        .from("rentals")
        .select("*")
        .eq("customer_id", user.id)
        .in("status", list)
        .order("start_at", { ascending: i !== 3 })
        .limit(4),
    ),
  );
  return (
    <>
      <div className="row between">
        <h1>Salut, {user.first_name}!</h1>
        {user.role === "admin" ? (
          <CTA href="/admin">Administrare</CTA>
        ) : (
          <CTA href="/drone">Rezervă o dronă</CTA>
        )}
      </div>
      {groups.map(([name], i) => (
        <section key={name} className="panel stack">
          <h3>{name}</h3>
          <RentalTable rows={read(data[i])} />
        </section>
      ))}
      <Link href="/client/inchirieri">Vezi toate închirierile →</Link>
    </>
  );
}
