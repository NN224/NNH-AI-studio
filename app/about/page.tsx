import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Zap, Shield, Globe } from "lucide-react";

export const metadata = {
  title: "About | NNH AI Studio",
  description: "About NNH AI Studio - AI-powered Google Business Profile management platform.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#020202] text-zinc-300">
      {/* Header */}
      <header className="border-b border-zinc-900">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/nnh-logo.png" alt="NNH AI Studio" width={24} height={24} />
            <span className="text-white font-medium text-sm">NNH AI Studio</span>
          </Link>
          <Link 
            href="/"
            className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-4xl mx-auto px-6 py-20 text-center">
        <h1 className="text-4xl font-semibold text-white mb-4">
          About NNH AI Studio
        </h1>
        <p className="text-lg text-zinc-400 max-w-2xl mx-auto">
          We're building the future of local business management with AI-powered tools 
          that help you grow your online presence.
        </p>
      </section>

      {/* Mission */}
      <section className="max-w-4xl mx-auto px-6 pb-16">
        <div className="bg-zinc-900/30 border border-zinc-800 rounded-2xl p-8 md:p-12">
          <h2 className="text-2xl font-medium text-white mb-4">Our Mission</h2>
          <p className="text-zinc-400 leading-relaxed text-lg">
            To empower local businesses with intelligent tools that simplify Google Business 
            Profile management, automate reputation monitoring, and drive growth through 
            AI-powered insights.
          </p>
        </div>
      </section>

      {/* Values */}
      <section className="max-w-4xl mx-auto px-6 pb-20">
        <h2 className="text-2xl font-medium text-white mb-8 text-center">What We Stand For</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="p-6 rounded-xl bg-zinc-900/20 border border-zinc-800">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <Zap className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-lg font-medium text-white mb-2">Innovation</h3>
            <p className="text-zinc-500 text-sm">
              We leverage cutting-edge AI to solve real business problems and save you time.
            </p>
          </div>
          
          <div className="p-6 rounded-xl bg-zinc-900/20 border border-zinc-800">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center mb-4">
              <Shield className="w-5 h-5 text-blue-400" />
            </div>
            <h3 className="text-lg font-medium text-white mb-2">Trust</h3>
            <p className="text-zinc-500 text-sm">
              Your data security is our priority. We follow industry best practices to protect your information.
            </p>
          </div>
          
          <div className="p-6 rounded-xl bg-zinc-900/20 border border-zinc-800">
            <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center mb-4">
              <Globe className="w-5 h-5 text-green-400" />
            </div>
            <h3 className="text-lg font-medium text-white mb-2">Simplicity</h3>
            <p className="text-zinc-500 text-sm">
              Complex tools made simple. We believe powerful software should be easy to use.
            </p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-6 pb-20 text-center">
        <h2 className="text-2xl font-medium text-white mb-4">Ready to get started?</h2>
        <p className="text-zinc-400 mb-8">
          Join businesses already using NNH AI Studio to manage their online presence.
        </p>
        <div className="flex justify-center gap-4">
          <Link
            href="/signup"
            className="px-6 py-2.5 rounded-full bg-white text-black text-sm font-medium hover:bg-zinc-200 transition-colors"
          >
            Get Started Free
          </Link>
          <Link
            href="/contact"
            className="px-6 py-2.5 rounded-full bg-zinc-900 text-white text-sm font-medium border border-zinc-800 hover:bg-zinc-800 transition-colors"
          >
            Contact Us
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-8">
        <div className="max-w-4xl mx-auto px-6 flex justify-between items-center text-xs text-zinc-600">
          <span>© {new Date().getFullYear()} NNH AI Studio</span>
          <div className="flex gap-6">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
            <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
