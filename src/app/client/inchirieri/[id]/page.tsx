import { Rental } from "@/features/rentals";
import type { Detail } from "@/components/ui";
export default async function Page({ searchParams, params }: Detail) {
  return (
    <Rental
      admin={false}
      id={(await params).id}
      msg={(await searchParams).msg}
    />
  );
}
