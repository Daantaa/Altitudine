import { Profile } from "@/features/profile";
import type { Detail } from "@/components/ui";
export default async function Page({ searchParams, params }: Detail) {
  return <Profile id={(await params).id} msg={(await searchParams).msg} />;
}
