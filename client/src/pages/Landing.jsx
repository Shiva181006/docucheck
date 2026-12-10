import { useState } from 'react';
import BeforeAfterSection from '../components/landing/BeforeAfterSection';
import FaqSection from '../components/landing/FaqSection';
import FeaturesSection from '../components/landing/FeaturesSection';
import FooterSection from '../components/landing/FooterSection';
import HeroSection from '../components/landing/HeroSection';
import HowItWorksSection from '../components/landing/HowItWorksSection';
import InteractiveDemoSection from '../components/landing/InteractiveDemoSection';
import LandingNavbar from '../components/landing/LandingNavbar';
import PrivacySection from '../components/landing/PrivacySection';
import ProblemSection from '../components/landing/ProblemSection';
import ProductPreviewSection from '../components/landing/ProductPreviewSection';
import ScrollProgressBar from '../components/landing/ScrollProgressBar';
import SupportedDocsMarquee from '../components/landing/SupportedDocsMarquee';
import UnderTheHoodSection from '../components/landing/UnderTheHoodSection';
import { LANDING_COPY } from '../components/landing/landingCopy';

export default function Landing() {
  const [lang, setLang] = useState('en');
  const copy = LANDING_COPY[lang];

  return (
    <div id="top" className="min-h-dvh overflow-x-clip bg-[var(--bg-paper)] text-[var(--ink-primary)]">
      <ScrollProgressBar />
      <LandingNavbar
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
        copy={copy.nav}
      />

      <main>
        <HeroSection copy={copy.hero} />
        <SupportedDocsMarquee copy={copy.supportedDocs} />
        <ProblemSection copy={copy.problem} />
        <ProductPreviewSection copy={copy.preview} />
        <BeforeAfterSection copy={copy.beforeAfter} />
        <HowItWorksSection copy={copy.howItWorks} />
        <InteractiveDemoSection copy={copy.demo} />
        <FeaturesSection copy={copy.features} />
        <UnderTheHoodSection copy={copy.underTheHood} />
        <PrivacySection copy={copy.privacy} />
        <FaqSection copy={copy.faq} />
      </main>

      <FooterSection cta={copy.cta} footer={copy.footer} />
    </div>
  );
}
