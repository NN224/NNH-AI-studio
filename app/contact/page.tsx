import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Mail, MapPin, Clock } from "lucide-react";

export const metadata = {
  title: "Contact | NNH AI Studio",
  description: "Contact NNH AI Studio - Get in touch with our team.",
};

export default function ContactPage() {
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

      {/* Content */}
      <main className="max-w-4xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-semibold text-white mb-4">Get in Touch</h1>
          <p className="text-lg text-zinc-400">
            Have a question or need help? We'd love to hear from you.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-12">
          {/* Contact Info */}
          <div className="space-y-8">
            <div>
              <h2 className="text-xl font-medium text-white mb-6">Contact Information</h2>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium mb-1">Email</h3>
                    <a 
                      href="mailto:support@nnh.ae" 
                      className="text-zinc-400 hover:text-primary transition-colors"
                    >
                      support@nnh.ae
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium mb-1">Location</h3>
                    <p className="text-zinc-400">Dubai, United Arab Emirates</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-5 h-5 text-green-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium mb-1">Response Time</h3>
                    <p className="text-zinc-400">Usually within 24 hours</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-zinc-900/30 border border-zinc-800">
              <h3 className="text-white font-medium mb-2">Need immediate help?</h3>
              <p className="text-zinc-500 text-sm mb-4">
                Check out our FAQ section for quick answers to common questions.
              </p>
              <Link 
                href="/#faq" 
                className="text-primary text-sm hover:underline"
              >
                Visit FAQ →
              </Link>
            </div>
          </div>

          {/* Contact Form */}
          <div className="bg-zinc-900/30 border border-zinc-800 rounded-2xl p-8">
            <h2 className="text-xl font-medium text-white mb-6">Send us a message</h2>
            <form className="space-y-5">
              <div>
                <label htmlFor="name" className="block text-sm text-zinc-400 mb-2">
                  Name
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  className="w-full px-4 py-2.5 rounded-lg bg-black border border-zinc-800 text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-700 transition-colors"
                  placeholder="Your name"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm text-zinc-400 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  className="w-full px-4 py-2.5 rounded-lg bg-black border border-zinc-800 text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-700 transition-colors"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label htmlFor="subject" className="block text-sm text-zinc-400 mb-2">
                  Subject
                </label>
                <select
                  id="subject"
                  name="subject"
                  className="w-full px-4 py-2.5 rounded-lg bg-black border border-zinc-800 text-white focus:outline-none focus:border-zinc-700 transition-colors"
                >
                  <option value="general">General Inquiry</option>
                  <option value="support">Technical Support</option>
                  <option value="billing">Billing Question</option>
                  <option value="feedback">Feedback</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label htmlFor="message" className="block text-sm text-zinc-400 mb-2">
                  Message
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={5}
                  className="w-full px-4 py-2.5 rounded-lg bg-black border border-zinc-800 text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-700 transition-colors resize-none"
                  placeholder="How can we help you?"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-white text-black font-medium hover:bg-zinc-200 transition-colors"
              >
                Send Message
              </button>
              
              <p className="text-xs text-zinc-600 text-center">
                By submitting, you agree to our{" "}
                <Link href="/privacy" className="text-zinc-400 hover:text-white">
                  Privacy Policy
                </Link>
              </p>
            </form>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-8 mt-12">
        <div className="max-w-4xl mx-auto px-6 flex justify-between items-center text-xs text-zinc-600">
          <span>© {new Date().getFullYear()} NNH AI Studio</span>
          <div className="flex gap-6">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
            <Link href="/about" className="hover:text-white transition-colors">About</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
