import { Results } from "@/features/catalog";
import type { Search } from "@/components/ui";
export default async function Page({ searchParams }: Search) {
  return (
    <section className="wrap blockSpace stack">
      <p className="kicker">Flota noastră</p>
      <h1>Drone de închiriat</h1>
      <Results p={await searchParams} />
    </section>
  );
}
