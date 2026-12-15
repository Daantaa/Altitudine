import { Inventory } from "@/features/inventory";
import type { Search } from "@/components/ui";
export default async function Page({ searchParams }: Search) {
  return <Inventory kind="clienti" p={await searchParams} />;
}
