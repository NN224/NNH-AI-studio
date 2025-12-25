import {
  HeroSection,
  BentoFeatures,
  LogoTicker,
  CTASection,
  Footer,
} from "@/components/landing";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-black">
      <HeroSection />
      <LogoTicker />
      <BentoFeatures />
      <CTASection />
      <Footer />
    </main>
  );
}
