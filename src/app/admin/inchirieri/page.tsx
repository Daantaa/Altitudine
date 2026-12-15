import { Rentals } from "@/features/rentals";
import type { Search } from "@/components/ui";
export default async function Page({ searchParams }: Search) {
  return <Rentals admin={true} p={await searchParams} />;
}
