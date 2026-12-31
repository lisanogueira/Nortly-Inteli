import { LandingApp } from '../components/landing-app';
import { LandingAxes } from '../components/landing-axes';
import { LandingCta } from '../components/landing-cta';
import { LandingFaq } from '../components/landing-faq';
import { LandingFooter } from '../components/landing-footer';
import { LandingHero } from '../components/landing-hero';
import { LandingInside } from '../components/landing-inside';
import { LandingNav } from '../components/landing-nav';
import { LandingRoadmap } from '../components/landing-roadmap';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-violet-tint/50">
      <LandingNav />
      <main>
        <LandingHero />
        <LandingApp />
        <LandingAxes />
        <LandingInside />
        <LandingRoadmap />
        <LandingFaq />
        <LandingCta />
      </main>
      <LandingFooter />
    </div>
  );
}
