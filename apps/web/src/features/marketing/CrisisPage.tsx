import { AlertTriangle, Phone } from 'lucide-react';
import { Card, Reveal } from '@/components/ui';
import { IMAGES } from '@/assets/images';

// PLACEHOLDER phone numbers — replace with real regional emergency/hotline numbers before launch.
const EMERGENCY_RESOURCES = [
  { name: 'Police / Emergency', number: '[PLACEHOLDER] 911', description: 'For immediate physical danger, call emergency services first.' },
  { name: 'Domestic Violence Hotline', number: '[PLACEHOLDER] 1-800-000-0000', description: 'Confidential 24/7 support for domestic violence situations.' },
  { name: 'Suicide Prevention Hotline', number: '[PLACEHOLDER] 988', description: 'Free, confidential support for people in crisis, 24/7.' },
  { name: 'Public Defender', number: '[PLACEHOLDER] 1-800-000-0001', description: 'If you are facing criminal charges and cannot afford a lawyer.' },
];

export default function CrisisPage() {
  return (
    <div className="px-4 md:px-8 py-12 lg:py-16">
      <div className="max-w-4xl mx-auto space-y-12">
        <Reveal>
          <div role="alert" className="flex items-start gap-4 p-6 rounded-2xl border border-danger-solid/20 bg-danger-bg shadow-sm transition-all duration-base hover:shadow-md">
            <AlertTriangle className="w-8 h-8 text-danger-fg shrink-0 mt-0.5 animate-pulse-subtle" aria-hidden="true" />
            <div>
              <h1 className="text-xl font-bold text-danger-fg mb-2">If you are in immediate danger</h1>
              <p className="text-base text-content-body leading-relaxed">
                LegalAid is not an emergency service and cannot respond in real time. If you are in immediate physical
                danger, please contact emergency services right away using the resources listed below.
              </p>
            </div>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          <div className="space-y-4">
            <Reveal delayMs={100}>
              <h2 className="text-2xl font-bold text-content-primary mb-6">Emergency Contacts</h2>
            </Reveal>
            {EMERGENCY_RESOURCES.map((resource, index) => (
              <Reveal key={resource.name} delayMs={150 + index * 100}>
                <Card className="flex items-start gap-4 p-5 transition-all duration-base hover:-translate-y-0.5 hover:shadow-md border-border hover:border-border-strong">
                  <div className="p-2.5 rounded-lg bg-surface-sunken text-content-secondary">
                    <Phone className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-content-primary">{resource.name}</h3>
                    <p className="text-xl font-mono font-bold text-brand-primary mt-1">{resource.number}</p>
                    <p className="text-sm text-content-secondary mt-1">{resource.description}</p>
                  </div>
                </Card>
              </Reveal>
            ))}
          </div>

          <Reveal delayMs={200} className="lg:sticky lg:top-24">
            <div className="space-y-6">
              <img
                src={IMAGES.crisisSupport.src}
                alt={IMAGES.crisisSupport.alt}
                width={IMAGES.crisisSupport.width}
                height={IMAGES.crisisSupport.height}
                className="w-full h-auto rounded-2xl shadow-lg object-cover aspect-[4/3] border border-border"
                loading="eager"
              />
              <div className="p-6 rounded-2xl bg-surface-raised border border-border shadow-sm">
                <h3 className="text-base font-semibold text-content-primary mb-2">Looking for general help?</h3>
                <p className="text-sm text-content-body mb-4">
                  If this is not a life-threatening emergency, you can register and submit a case to get matching volunteer lawyer assistance.
                </p>
                <div className="flex gap-3">
                  <a href="/" className="text-sm font-semibold text-brand-primary hover:text-brand-primary-hover transition-colors">
                    Back to Homepage &rarr;
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
