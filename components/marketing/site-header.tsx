"use client";

import type React from "react";
import { useState, useEffect } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Menu, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { useTranslations } from "next-intl";
import { LanguageSwitcherCompact } from "@/components/ui/language-switcher";

export function SiteHeader(): React.ReactElement {
  const t = useTranslations("landing");
  const [user, setUser] = useState<User | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: "/features", label: t("nav_features") },
    { href: "/pricing", label: t("nav_pricing") },
    { href: "/compare", label: t("nav_compare") },
    { href: "/blog", label: t("nav_blog") },
    { href: "/tools", label: t("nav_tools") },
    { href: "/#how-it-works", label: t("nav_how_it_works") },
  ];

  useEffect(() => {
    const supabase = createClient();

    // Get initial user
    void supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session): void => {
      setUser(session?.user ?? null);
    });

    return (): void => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const handleScroll = (): void => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return (): void => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Close mobile menu on route change or resize
  useEffect(() => {
    const handleResize = (): void => {
      if (window.innerWidth >= 768) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return (): void => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return (): void => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  return (
    <>
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className={`fixed top-0 w-full z-50 h-14 transition-all duration-300 ${
          isScrolled || isMobileMenuOpen
            ? "bg-[#050505]/95 backdrop-blur-xl border-b border-white/5"
            : "bg-transparent"
        }`}
      >
        <div className="max-w-6xl mx-auto px-6 h-full flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 z-10">
            <Image
              src="/nnh-logo.png"
              alt="NNH AI Studio"
              width={28}
              height={28}
              className="w-7 h-7"
            />
            <span className="text-white font-medium tracking-tight text-sm">
              NNH AI Studio
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-xs text-zinc-400 hover:text-white transition-colors font-medium"
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Desktop Auth Buttons */}
          <div className="hidden md:flex items-center gap-3">
            {/* Language Switcher */}
            <LanguageSwitcherCompact />

            {user ? (
              <Link
                href="/dashboard"
                className="group relative px-4 py-1.5 rounded-full bg-zinc-100 hover:bg-white text-black text-xs font-medium transition-all shadow-[0_0_10px_rgba(255,255,255,0.1)] hover:shadow-[0_0_15px_rgba(255,255,255,0.2)] flex items-center gap-1.5"
              >
                <span>{t("nav_dashboard")}</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform text-zinc-600" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-xs text-zinc-400 hover:text-white transition-colors font-medium"
                >
                  {t("nav_login")}
                </Link>
                <Link
                  href="/signup"
                  className="group relative px-4 py-1.5 rounded-full bg-zinc-100 hover:bg-white text-black text-xs font-medium transition-all shadow-[0_0_10px_rgba(255,255,255,0.1)] hover:shadow-[0_0_15px_rgba(255,255,255,0.2)] flex items-center gap-1.5"
                >
                  <span>{t("nav_start_free")}</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform text-zinc-600" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden z-10 p-2 -mr-2 text-zinc-400 hover:text-white transition-colors"
            aria-label={isMobileMenuOpen ? t("close_menu") : t("open_menu")}
          >
            {isMobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </motion.nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 md:hidden"
          >
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => setIsMobileMenuOpen(false)}
            />

            {/* Menu Content */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2, delay: 0.1 }}
              className="absolute top-14 left-0 right-0 bg-[#0A0A0A] border-b border-zinc-800 p-6"
            >
              <div className="flex flex-col gap-4">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-base text-zinc-300 hover:text-white transition-colors font-medium py-2"
                  >
                    {link.label}
                  </Link>
                ))}

                {/* Language Switcher - Mobile */}
                <div className="flex items-center justify-between py-2">
                  <span className="text-base text-zinc-300 font-medium">
                    {t("nav_language")}
                  </span>
                  <LanguageSwitcherCompact />
                </div>

                <div className="h-px bg-zinc-800 my-2" />

                {user ? (
                  <Link
                    href="/dashboard"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-full py-3 rounded-full bg-zinc-100 hover:bg-white text-black text-sm font-medium transition-all text-center"
                  >
                    {t("nav_go_to_dashboard")}
                  </Link>
                ) : (
                  <div className="flex flex-col gap-3">
                    <Link
                      href="/login"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="w-full py-3 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 text-sm font-medium transition-all text-center hover:bg-zinc-800"
                    >
                      {t("nav_login")}
                    </Link>
                    <Link
                      href="/signup"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="w-full py-3 rounded-full bg-primary hover:bg-primary/90 text-white text-sm font-medium transition-all text-center"
                    >
                      {t("start_free_trial")}
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
