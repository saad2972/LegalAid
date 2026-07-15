import { useEffect } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Home as HomeIcon, Users, Briefcase, Globe } from 'lucide-react';
import { Card, Button, Reveal } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { IMAGES } from '@/assets/images';
import { EligibilityChecker } from './EligibilityChecker';

const DOMAINS = [
  { key: 'tenancy', label: 'Tenancy', icon: HomeIcon, description: 'Eviction notices, deposits, lease disputes.' },
  { key: 'family', label: 'Family', icon: Users, description: 'Custody, separation, family court matters.' },
  { key: 'employment', label: 'Employment', icon: Briefcase, description: 'Wrongful termination, wages, workplace disputes.' },
  { key: 'immigration', label: 'Immigration', icon: Globe, description: 'Visas, appeals, status questions.' },
];

/** Scrolls to the in-page eligibility checker when arriving via a #hash link from another route. */
function useScrollToHash() {
  const location = useLocation();
  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    const node = document.getElementById(id);
    node?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [location.hash]);
}

export default function HomePage() {
  const user = useAuthStore((state) => state.user);
  useScrollToHash();
  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <div>
      <section className="px-4 md:px-8 py-16 lg:py-24 bg-brand-primary-subtle overflow-hidden">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <Reveal className="text-center lg:text-left">
            <h1 className="text-4xl leading-tight font-bold text-content-primary mb-4">
              Bridging the Justice Gap with AI-Assisted Legal Aid.
            </h1>
            <p className="text-lg leading-relaxed text-content-body max-w-prose mx-auto lg:mx-0 mb-8">
              Free legal help for those who need it most — matched quickly to the right volunteer lawyer, with AI
              doing the busywork so volunteers can focus on what matters.
            </p>
            <a href="#eligibility-check">
              <Button size="lg" className="hover:scale-105 active:scale-95 transition-transform duration-fast">
                Get Legal Help Now
              </Button>
            </a>
          </Reveal>
          <Reveal delayMs={120}>
            <img
              src={IMAGES.marketingHero.src}
              alt={IMAGES.marketingHero.alt}
              width={IMAGES.marketingHero.width}
              height={IMAGES.marketingHero.height}
              className="w-full h-auto rounded-2xl shadow-lg object-cover aspect-[3/2]"
              loading="eager"
            />
          </Reveal>
        </div>
      </section>

      <section className="px-4 md:px-8 py-12 lg:py-16">
        <Reveal>
          <EligibilityChecker />
        </Reveal>
      </section>

      <section className="px-4 md:px-8 py-12 lg:py-16 bg-surface-raised border-y border-border">
        <div className="max-w-7xl mx-auto">
          <Reveal>
            <h2 className="text-2xl leading-snug font-semibold text-content-primary text-center mb-8">
              What areas do we help with?
            </h2>
          </Reveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
            {DOMAINS.map((domain, index) => (
              <Reveal key={domain.key} delayMs={index * 80}>
                <Link to={`/resources?domain=${domain.key}`}>
                  <Card interactive className="h-full transition-transform duration-base hover:-translate-y-1 hover:scale-[1.02]">
                    <domain.icon className="w-8 h-8 text-brand-primary mb-3" aria-hidden="true" />
                    <h3 className="text-lg font-semibold text-content-primary mb-1">{domain.label}</h3>
                    <p className="text-sm text-content-secondary">{domain.description}</p>
                  </Card>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 md:px-8 py-16 lg:py-20">
        <Reveal>
          <Card emphasized className="max-w-5xl mx-auto p-0 overflow-hidden border border-border">
            <div className="grid grid-cols-1 md:grid-cols-2 items-center">
              <div className="p-8 md:p-12 space-y-6">
                <h2 className="text-3xl font-bold text-content-primary">Become a Volunteer</h2>
                <p className="text-base text-content-body leading-relaxed">
                  Give 4–8 hours a week and help someone navigate a legal problem they can't face alone. Our AI drafts the
                  case summaries and letters — you bring the legal judgment and empathy.
                </p>
                <div className="pt-2">
                  <Link to="/volunteer">
                    <Button size="lg" variant="primary" className="hover:scale-105 active:scale-95 transition-transform duration-fast shadow-md">
                      Join as a Volunteer
                    </Button>
                  </Link>
                </div>
              </div>
              <div className="h-full min-h-[300px]">
                <img
                  src={IMAGES.landingFeatures.src}
                  alt={IMAGES.landingFeatures.alt}
                  width={IMAGES.landingFeatures.width}
                  height={IMAGES.landingFeatures.height}
                  className="w-full h-full object-cover aspect-video md:aspect-auto"
                  loading="lazy"
                />
              </div>
            </div>
          </Card>
        </Reveal>
      </section>
    </div>
  );
}
