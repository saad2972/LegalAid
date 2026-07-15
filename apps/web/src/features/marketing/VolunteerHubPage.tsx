import { Link } from 'react-router-dom';
import { Sparkles, ShieldCheck, Clock } from 'lucide-react';
import { Card, Button, Reveal } from '@/components/ui';
import { IMAGES } from '@/assets/images';

export default function VolunteerHubPage() {
  return (
    <div className="px-4 md:px-8 py-12 lg:py-16">
      <div className="max-w-4xl mx-auto space-y-16">
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <Reveal className="text-center lg:text-left">
            <Clock className="w-10 h-10 text-brand-primary mx-auto lg:mx-0 mb-4" aria-hidden="true" />
            <h1 className="text-3xl leading-tight font-semibold text-content-primary mb-4">Volunteer your time, change a life</h1>
            <p className="text-lg leading-relaxed text-content-body max-w-prose mx-auto lg:mx-0">
              Most volunteers give just 4–8 hours a week. You choose your legal domain and availability — LegalAid
              matches you with cases that fit your schedule and expertise. No case is ever assigned without your say.
            </p>
          </Reveal>
          <Reveal delayMs={120}>
            <img
              src={IMAGES.volunteerHub.src}
              alt={IMAGES.volunteerHub.alt}
              width={IMAGES.volunteerHub.width}
              height={IMAGES.volunteerHub.height}
              className="w-full h-auto rounded-2xl shadow-md object-cover aspect-[3/2]"
              loading="lazy"
            />
          </Reveal>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          <Reveal delayMs={40}>
            <Card className="flex flex-col justify-between h-full p-6 transition-all duration-base hover:-translate-y-1 hover:shadow-lg hover:border-brand-primary/20">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-ai-bg text-ai-solid">
                  <Sparkles className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-content-primary mb-2">The AI Advantage</h2>
                  <p className="text-sm text-content-body leading-relaxed">
                    When it's time to write an advisory letter, our AI drafts a first version from your consultation
                    notes — greeting, legal context, recommended next steps, and a fixed disclaimer — in seconds. You
                    review, edit, and approve every word before anything reaches a citizen.
                  </p>
                </div>
              </div>
            </Card>
          </Reveal>

          <Reveal delayMs={120}>
            <Card className="flex flex-col justify-between h-full p-6 transition-all duration-base hover:-translate-y-1 hover:shadow-lg hover:border-brand-primary/20">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-brand-primary-subtle text-brand-primary">
                  <ShieldCheck className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-content-primary mb-2">Verified Matching</h2>
                  <p className="text-sm text-content-body leading-relaxed">
                    All applications are reviewed and verified by a Supervisor before account activation. We confirm
                    your bar registration and legal domain before you're matched with your first case, ensuring high-quality advice.
                  </p>
                </div>
              </div>
            </Card>
          </Reveal>
        </div>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center bg-surface-raised p-8 rounded-3xl border border-border">
          <Reveal className="space-y-4">
            <h2 className="text-2xl font-bold text-content-primary">Onboarding Process</h2>
            <p className="text-base text-content-body leading-relaxed">
              Applying takes just 5 minutes. Once approved, you gain access to the dashboard where you can define your hours, pick up open cases in your domain, and start helping clients immediately.
            </p>
            <div className="pt-2">
              <Link to="/register-volunteer">
                <Button size="lg" className="hover:scale-105 active:scale-95 transition-transform duration-fast shadow-md">
                  Apply to Volunteer Now
                </Button>
              </Link>
            </div>
          </Reveal>
          <Reveal delayMs={150}>
            <img
              src={IMAGES.volunteerOnboarding.src}
              alt={IMAGES.volunteerOnboarding.alt}
              width={IMAGES.volunteerOnboarding.width}
              height={IMAGES.volunteerOnboarding.height}
              className="w-full h-auto rounded-2xl shadow-md object-cover aspect-[4/3] border border-border"
              loading="lazy"
            />
          </Reveal>
        </section>
      </div>
    </div>
  );
}
