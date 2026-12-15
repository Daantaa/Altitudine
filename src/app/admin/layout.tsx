import { Shell } from "@/features/shell";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell admin={true}>{children}</Shell>;
}
