import { LandingCta } from '../components/landing-cta';
import { LandingFaq } from '../components/landing-faq';
import { LandingFeatures } from '../components/landing-features';
import { LandingFooter } from '../components/landing-footer';
import { LandingHero } from '../components/landing-hero';
import { LandingHow } from '../components/landing-how';
import { LandingNav } from '../components/landing-nav';
import { LandingRoadmap } from '../components/landing-roadmap';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-bg">
      <LandingNav />
      <main>
        <LandingHero />
        <LandingHow />
        <LandingFeatures />
        <LandingRoadmap />
        <LandingFaq />
        <LandingCta />
      </main>
      <LandingFooter />
    </div>
  );
}
