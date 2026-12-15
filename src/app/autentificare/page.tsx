import { Access } from "@/features/access";
import type { Search } from "@/components/ui";
export default async function Page({ searchParams }: Search) {
  return (
    <Access
      drone={(await searchParams).drone}
      mode="autentificare"
      msg={(await searchParams).msg}
    />
  );
}
