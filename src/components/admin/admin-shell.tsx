import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  BarChart3,
  ExternalLink,
  Eye,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Palette,
  ShoppingBag,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { PreviewPanel } from "@/components/admin/preview-panel";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { signOutUser } from "@/lib/firebase-auth";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { to: "/admin", label: "Ringkasan", icon: LayoutDashboard },
  { to: "/admin/profile", label: "Profil", icon: UserRound },
  { to: "/admin/links", label: "Link", icon: Link2 },
  { to: "/admin/products", label: "Produk", icon: ShoppingBag },
  { to: "/admin/appearance", label: "Tampilan", icon: Palette },
  { to: "/admin/analytics", label: "Analitik", icon: BarChart3 },
];

function useIsActive() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (to: string) => (to === "/admin" ? pathname === "/admin" : pathname.startsWith(to));
}

async function performSignOut(queryClient: ReturnType<typeof useQueryClient>) {
  await queryClient.cancelQueries();
  queryClient.clear();
  await signOutUser();
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const isActive = useIsActive();
  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const active = isActive(item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors " +
              (active
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground")
            }
          >
            <item.icon className="h-[18px] w-[18px]" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Logo() {
  return (
    <Link to="/admin" className="flex items-center gap-2.5 px-1">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary shadow-soft">
        <Link2 className="h-5 w-5 text-primary-foreground" />
      </span>
      <span className="text-[15px] font-bold tracking-tight">CreatorBio</span>
    </Link>
  );
}

function SignOutButton({ className }: { className?: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return (
    <Button
      variant="ghost"
      className={"w-full justify-start gap-3 text-muted-foreground " + (className ?? "")}
      onClick={async () => {
        await performSignOut(queryClient);
        void navigate({ to: "/login", replace: true });
      }}
    >
      <LogOut className="h-[18px] w-[18px]" />
      Keluar
    </Button>
  );
}

export function AdminSidebar() {
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-card p-4 md:flex">
      <div className="mb-6 px-1 pt-1">
        <Logo />
      </div>
      <NavLinks />
      <div className="mt-auto flex flex-col gap-1 border-t pt-3">
        <PublicPageLink />
        <SignOutButton />
      </div>
    </aside>
  );
}

export function PublicPageLink({ full = false }: { full?: boolean }) {
  return (
    <Button variant="ghost" asChild className={"justify-start gap-3 text-muted-foreground " + (full ? "w-full" : "")}>
      <Link to="/admin/profile">
        <ExternalLink className="h-[18px] w-[18px]" />
        Lihat Halaman Publik
      </Link>
    </Button>
  );
}

export function MobileHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 flex items-center justify-between border-b bg-card/90 px-4 py-3 backdrop-blur md:hidden">
      <Logo />
      <div className="flex items-center gap-1">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Buka menu">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-4">
            <SheetTitle className="sr-only">Menu navigasi</SheetTitle>
            <div className="mb-6 pt-1">
              <Logo />
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
            <div className="mt-6 flex flex-col gap-1 border-t pt-3">
              <PublicPageLink full />
              <SignOutButton />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

/** Floating button + sheet that opens the live preview on small screens. */
export function MobilePreview() {
  const [open, setOpen] = useState(false);
  return (
    <div className="xl:hidden">
      <Button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 h-12 rounded-full px-5 shadow-lift"
        aria-label="Buka preview halaman"
      >
        <Eye className="h-5 w-5" />
        Preview
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full max-w-md overflow-y-auto p-4 sm:max-w-lg">
          <SheetTitle className="sr-only">Preview halaman publik</SheetTitle>
          <PreviewPanel />
        </SheetContent>
      </Sheet>
    </div>
  );
}
