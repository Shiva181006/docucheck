import { useState } from 'react';
import FaqSection from '../components/landing/FaqSection';
import FeaturesSection from '../components/landing/FeaturesSection';
import FooterSection from '../components/landing/FooterSection';
import HeroSection from '../components/landing/HeroSection';
import HowItWorksSection from '../components/landing/HowItWorksSection';
import InteractiveDemoSection from '../components/landing/InteractiveDemoSection';
import LandingNavbar from '../components/landing/LandingNavbar';
import PrivacySection from '../components/landing/PrivacySection';
import ProblemSection from '../components/landing/ProblemSection';
import { LANDING_COPY } from '../components/landing/landingCopy';

export default function Landing() {
  const [lang, setLang] = useState('en');
  const copy = LANDING_COPY[lang];

  return (
    <div id="top" className="min-h-screen bg-[var(--bg-paper)] text-[var(--ink-primary)]">
      <LandingNavbar
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
        copy={copy.nav}
      />

      <main>
        <HeroSection copy={copy.hero} />
        <ProblemSection copy={copy.problem} />
        <HowItWorksSection copy={copy.howItWorks} />
        <InteractiveDemoSection copy={copy.demo} />
        <FeaturesSection copy={copy.features} />
        <PrivacySection copy={copy.privacy} />
        <FaqSection copy={copy.faq} />
      </main>

      <FooterSection cta={copy.cta} footer={copy.footer} />
    </div>
  );
}
