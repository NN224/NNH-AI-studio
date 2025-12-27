"use client";

import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface ChangelogLayoutProps {
  children: React.ReactNode;
}

export function ChangelogLayout({ children }: ChangelogLayoutProps) {
  return (
    <div className="min-h-screen bg-black text-zinc-300">
      {/* Subtle gradient background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/[0.03] blur-[150px] rounded-full" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-black/80 border-b border-zinc-900">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Home
          </Link>
          <Button asChild size="sm" variant="outline" className="border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-900">
            <Link href="/signup">Get Started</Link>
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative">
        <div className="max-w-4xl mx-auto px-6 py-20">
          {/* Page Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mb-20"
          >
            <p className="text-sm text-primary font-medium mb-3">Changelog</p>
            <h1 className="text-4xl md:text-5xl font-semibold text-white tracking-tight mb-4">
              What&apos;s new
            </h1>
            <p className="text-lg text-zinc-500 max-w-xl">
              All the latest updates, improvements, and fixes to NNH AI Studio.
            </p>
          </motion.div>

          {/* Timeline */}
          <div className="space-y-0">{children}</div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-8">
        <div className="max-w-4xl mx-auto px-6 flex items-center justify-between">
          <p className="text-xs text-zinc-600">
            © {new Date().getFullYear()} NNH AI Studio
          </p>
          <Link href="/" className="text-xs text-zinc-600 hover:text-zinc-400 transition">
            Back to home
          </Link>
        </div>
      </footer>
    </div>
  );
}
