import ContactSection from "@/components/home/ContactSection";
import FeaturedSection from "@/components/home/FeaturedSection";
import HeroBanner from "@/components/home/HeroBanner";

export default function HomePage() {
  return (
    <main>
      <HeroBanner />
      <FeaturedSection />
      <ContactSection />
    </main>
  );
}
