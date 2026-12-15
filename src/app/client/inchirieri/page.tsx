import { Rentals } from "@/features/rentals";
import type { Search } from "@/components/ui";
export default async function Page({ searchParams }: Search) {
  return <Rentals admin={false} p={await searchParams} />;
}
