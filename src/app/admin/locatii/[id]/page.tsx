import { Editor } from "@/features/inventory";
import type { Detail } from "@/components/ui";
export default async function Page({ params, searchParams }: Detail) {
  return (
    <Editor
      id={(await params).id}
      fleet={false}
      msg={(await searchParams).msg}
    />
  );
}
