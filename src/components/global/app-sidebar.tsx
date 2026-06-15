"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FlaskConical,
  Database,
  BrainCircuit,
  FileText,
  LayoutDashboard,
  Atom,
  Menu,
  X,
  Sparkles,
  ShoppingBasket,
  Target,
  Beaker,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/compounds", label: "Compound Search", icon: FlaskConical },
  { href: "/columns", label: "Column Database", icon: Database },
  { href: "/predict", label: "AI Prediction", icon: BrainCircuit },
  { href: "/methods", label: "Method Builder", icon: FileText },
  { href: "/pharmacopeia", label: "Products", icon: Target },
  { href: "/evalution", label: "Evaluation", icon: Beaker },
];

export function AppSidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Mobile toggle */}
      <Button
        variant="outline"
        size="icon"
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed top-4 left-4 z-50 md:hidden"
        aria-label="Toggle menu"
      >
        {mobileOpen ? (
          <X size={20} className="text-primary" />
        ) : (
          <Menu size={20} className="text-primary" />
        )}
      </Button>

      {/* Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`bg-background fixed top-0 left-0 z-40 flex h-screen w-64 flex-col border-r transition-transform md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 border-b p-5">
          <Link href="/" className="flex items-center gap-3 no-underline">
            <div className="bg-primary flex h-9 w-9 items-center justify-center rounded-lg">
              <Atom size={20} className="text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-foreground font-display text-base font-bold">
                HPLC<span className="text-primary">AI</span>
              </h1>
              <p className="text-muted-foreground text-[10px] tracking-widest uppercase">
                Intelligence Platform
              </p>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex flex-1 flex-col gap-1 p-3">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`hover:bg-accent hover:text-accent-foreground mt-1 flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-accent text-accent-foreground border-primary border-l-4 pl-2"
                    : "text-muted-foreground"
                }`}
                onClick={() => setMobileOpen(false)}
              >
                <item.icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
