import { Shell } from "@/features/shell";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell admin={false}>{children}</Shell>;
}
