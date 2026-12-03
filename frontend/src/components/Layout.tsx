import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Show, useClerk } from "@clerk/react";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "motion/react";
import { Compass, Flag, LogOut, Map, Shield, Sparkles, Users } from "lucide-react";
import LevelAvatar from "@/components/LevelAvatar";
import { InstallBanner, InstallButton } from "@/components/InstallPrompt";
import { PointerGlow, ScrollTrack } from "@/components/Interaction";
import { useQueryClient } from "@tanstack/react-query";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { buttonVariants } from "@/components/ui/button";
import { useLang, useMe, useLangSync } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";

function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="flex items-center rounded-full border border-border p-0.5 text-xs" data-testid="lang-toggle">
      {(["de", "en"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          data-testid={`lang-${l}-button`}
          className={cn(
            "rounded-full px-2.5 py-1 font-medium uppercase tracking-wider transition-colors duration-200",
            lang === l ? "bg-copper text-background" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function PersonaMenu() {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const { signOut } = useClerk();
  const qc = useQueryClient();
  const navigate = useNavigate();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-testid="persona-menu-trigger"
        className="flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-3 transition-colors duration-200 hover:border-copper/60"
      >
        {me ? (
          <LevelAvatar src={me.avatar} level={me.character.level} size={28} testId="header-level-avatar" champion={!!me.champion} />
        ) : (
          <span className="size-7 rounded-full bg-surface-2" />
        )}
        <span className="hidden max-w-[160px] truncate font-serif text-sm italic md:inline" data-testid="persona-name">
          {me?.game_name ?? "…"}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={() => navigate("/atelier")} data-testid="menu-atelier">
          <Sparkles className="size-4" /> {t("nav.atelier")}
        </DropdownMenuItem>
        {me?.role === "admin" && (
          <DropdownMenuItem onClick={() => navigate("/admin")} data-testid="menu-admin">
            <Shield className="size-4" /> {t("nav.admin")}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <div className="px-1 py-1"><InstallButton className="h-8 w-full justify-start border-0 px-2 text-sm" /></div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          data-testid="menu-sign-out"
          onClick={async () => {
            qc.clear();
            await signOut({ redirectUrl: "/" });
          }}
        >
          <LogOut className="size-4" /> {t("nav.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const NAV = [
  { to: "/", key: "manifesto", icon: Compass, end: true },
  { to: "/challenges", key: "challenges", icon: Flag, end: false },
  { to: "/community", key: "community", icon: Users, end: false },
  { to: "/map", key: "map", icon: Map, end: false },
  { to: "/atelier", key: "atelier", icon: Sparkles, end: false },
];

export default function Layout() {
  useLangSync();
  const { t } = useTranslation();
  const location = useLocation();
  const { data: me } = useMe();
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-6 px-5 md:px-8">
          <Link to="/" className="flex items-baseline gap-2" data-testid="brand-link">
            <span className="font-serif text-xl font-semibold tracking-tight">Meilenstein</span>
            <span className="hidden size-1.5 rounded-full bg-copper sm:inline-block" />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                data-testid={`nav-${n.key}`}
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-3 py-1.5 text-sm transition-colors duration-200",
                    isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground",
                  )
                }
              >
                {t(`nav.${n.key}`)}
              </NavLink>
            ))}
            {me?.role === "admin" && (
              <NavLink
                to="/admin"
                data-testid="nav-admin"
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-3 py-1.5 text-sm transition-colors duration-200",
                    isActive ? "bg-accent text-accent-foreground" : "text-copper/80 hover:text-copper",
                  )
                }
              >
                {t("nav.admin")}
              </NavLink>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <LangToggle />
            <Show when="signed-out">
              <Link to="/sign-in" className={buttonVariants({ variant: "ghost", size: "sm" })} data-testid="header-sign-in">
                {t("nav.signIn")}
              </Link>
              <Link to="/sign-up" className={cn(buttonVariants({ size: "sm" }), "hidden sm:inline-flex")} data-testid="header-sign-up">
                {t("nav.signUp")}
              </Link>
            </Show>
            <Show when="signed-in">
              <PersonaMenu />
            </Show>
          </div>
        </div>
      </header>

      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="pb-24 md:pb-0"
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>

      <footer className="mt-24 hidden border-t border-border md:block">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between px-8 py-8 text-xs text-muted-foreground">
          <span>{t("landing.footer")}</span>
          <span className="font-serif italic">Bewegung &amp; Fürsorge</span>
        </div>
      </footer>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            data-testid={`mobile-nav-${n.key}`}
            className={({ isActive }) =>
              cn("flex flex-col items-center gap-1 py-2.5 text-[11px]", isActive ? "text-copper" : "text-muted-foreground")
            }
          >
            <n.icon className="size-5" />
            <span className="max-w-full truncate px-1">{t(`nav.${n.key}`)}</span>
          </NavLink>
        ))}
      </nav>
      <ScrollTrack />
      <PointerGlow />
      <InstallBanner />
      <Toaster richColors />
    </div>
  );
}
