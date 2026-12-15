import { Access } from "@/features/access";
import type { Search } from "@/components/ui";
export default async function Page({ searchParams }: Search) {
  return <Access mode="inregistrare" msg={(await searchParams).msg} />;
}
