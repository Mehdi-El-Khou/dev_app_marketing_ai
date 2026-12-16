import { AppShell } from "@/components/AppShell";

/** Layout de l'espace connecté (protégé par le middleware). */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
