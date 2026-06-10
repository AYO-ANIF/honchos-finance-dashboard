import { useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  ArrowDownToLine, 
  ArrowUpFromLine, 
  PiggyBank, 
  Wallet,
  TrendingUp,
  Menu,
  X,
} from "lucide-react";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/income", label: "Income", icon: ArrowDownToLine },
  { href: "/expenses", label: "Expenses", icon: ArrowUpFromLine },
  { href: "/savings", label: "Savings", icon: TrendingUp },
  { href: "/supplementary", label: "Supplementary", icon: PiggyBank },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">

      {/* ── Desktop sidebar ── */}
      <aside className="hidden md:flex w-64 border-r bg-sidebar flex-shrink-0 flex-col">
        <Brand />
        <nav className="flex-1 px-4 pt-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink key={item.href} item={item} active={location === item.href} />
          ))}
        </nav>
      </aside>

      {/* ── Mobile slide-over drawer ── */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMenuOpen(false)}
          />
          {/* Drawer */}
          <aside className="relative z-10 w-72 max-w-[85vw] bg-sidebar flex flex-col shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-sidebar-border">
              <Brand />
              <button
                onClick={() => setMenuOpen(false)}
                className="ml-2 p-1.5 rounded-md hover:bg-sidebar-accent/50 text-sidebar-foreground/70"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 px-4 pt-2 space-y-1 overflow-y-auto">
              {navItems.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  active={location === item.href}
                  onClick={() => setMenuOpen(false)}
                />
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* ── Main content ── */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Mobile top bar */}
        <header className="md:hidden flex items-center gap-3 px-4 py-3 border-b bg-background flex-shrink-0">
          <button
            onClick={() => setMenuOpen(true)}
            className="p-1.5 rounded-md hover:bg-muted text-foreground"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center text-primary-foreground flex-shrink-0">
              <Wallet className="h-4 w-4" />
            </div>
            <span className="font-bold text-sm tracking-wide text-primary uppercase">Honcho's Finance</span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto">
            {children}
          </div>
        </div>

        {/* ── Mobile bottom nav ── */}
        <nav className="md:hidden flex border-t bg-background flex-shrink-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 text-[10px] font-medium transition-colors ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? "text-primary" : ""}`} />
                {item.label === "Supplementary" ? "Extra" : item.label}
              </Link>
            );
          })}
        </nav>
      </main>
    </div>
  );
}

function Brand() {
  return (
    <div className="p-5 flex items-center gap-3 border-b border-sidebar-border">
      <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center text-primary-foreground flex-shrink-0 shadow-sm">
        <Wallet className="h-5 w-5" />
      </div>
      <div className="flex flex-col leading-tight">
        <span className="font-extrabold text-sm tracking-widest text-primary uppercase">Honcho's</span>
        <span className="font-semibold text-xs tracking-wide text-sidebar-foreground/70 uppercase">Finance Tracker</span>
      </div>
    </div>
  );
}

function NavLink({
  item,
  active,
  onClick,
}: {
  item: { href: string; label: string; icon: React.ElementType };
  active: boolean;
  onClick?: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onClick}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
      }`}
    >
      <Icon className="h-4 w-4 flex-shrink-0" />
      {item.label}
    </Link>
  );
}
