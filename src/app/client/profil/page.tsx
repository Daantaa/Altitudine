import { Profile } from "@/features/profile";
import type { Search } from "@/components/ui";
export default async function Page({ searchParams }: Search) {
  return <Profile msg={(await searchParams).msg} />;
}
