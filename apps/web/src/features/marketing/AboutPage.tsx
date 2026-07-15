import { MessageSquare, Upload, FileCheck, Lock } from 'lucide-react';
import { Card, Reveal } from '@/components/ui';
import { IMAGES } from '@/assets/images';

const JOURNEY_STEPS = [
  {
    icon: MessageSquare,
    title: 'Describe',
    description: 'Tell us about your problem in your own words. Our system routes it to the right legal area automatically.',
  },
  {
    icon: Upload,
    title: 'Connect & Upload',
    description: 'A volunteer lawyer picks up your case. Share documents, message them directly, and book an appointment when you need one.',
  },
  {
    icon: FileCheck,
    title: 'Receive Advice',
    description: 'Your volunteer prepares guidance and — where appropriate — a formal advisory letter, reviewed and sent to you.',
  },
];

export default function AboutPage() {
  return (
    <div className="px-4 md:px-8 py-12 lg:py-16">
      <div className="max-w-4xl mx-auto space-y-16">
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <Reveal>
            <h1 className="text-3xl leading-tight font-semibold text-content-primary mb-4">Our mission</h1>
            <p className="text-lg leading-relaxed text-content-body max-w-prose">
              Justice Connect exists to close the justice gap — the space between people who need legal help and the
              volunteer lawyers who can give it. Every year, thousands of people face eviction, unfair dismissal, or
              family disputes without ever speaking to a lawyer. LegalAid uses AI to route requests quickly and take
              the administrative burden off volunteers, so more people get help, faster.
            </p>
          </Reveal>
          <Reveal delayMs={120}>
            <img
              src={IMAGES.aboutJourney.src}
              alt={IMAGES.aboutJourney.alt}
              width={IMAGES.aboutJourney.width}
              height={IMAGES.aboutJourney.height}
              className="w-full h-auto rounded-2xl shadow-md object-cover aspect-[3/2]"
              loading="lazy"
            />
          </Reveal>
        </section>

        <section>
          <Reveal>
            <h2 className="text-2xl leading-snug font-semibold text-content-primary mb-8 text-center">How it works</h2>
          </Reveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {JOURNEY_STEPS.map((step, index) => (
              <Reveal key={step.title} delayMs={index * 100}>
                <Card className="relative h-full transition-transform duration-base hover:-translate-y-1 hover:shadow-md">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-brand-primary-subtle text-brand-primary font-semibold">
                      {index + 1}
                    </div>
                    <step.icon className="w-6 h-6 text-brand-primary" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-semibold text-content-primary mb-1">{step.title}</h3>
                  <p className="text-sm text-content-body">{step.description}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </section>

        <Reveal>
          <section>
            <Card className="flex items-start gap-4 bg-surface-sunken border-border">
              <Lock className="w-6 h-6 text-content-secondary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="text-base font-semibold text-content-primary mb-1">Scope & expectations</h3>
                <p className="text-sm text-content-body">
                  LegalAid connects you with a volunteer, not a full-service law firm. This is general legal guidance,
                  not a substitute for a formal lawyer-client relationship. Your information is only shared with the
                  volunteers and staff working on your case, and is never sold or used for marketing.
                </p>
              </div>
            </Card>
          </section>
        </Reveal>
      </div>
    </div>
  );
}
