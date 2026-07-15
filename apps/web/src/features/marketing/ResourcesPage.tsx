import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, Card, Accordion, Reveal } from '@/components/ui';
import { cn } from '@/lib/cn';
import { IMAGES } from '@/assets/images';
import type { AccordionItemData } from '@/components/ui/Accordion';

type DomainFilter = 'tenancy' | 'family' | 'employment' | 'immigration';

const DOMAIN_FILTERS: { key: DomainFilter; label: string }[] = [
  { key: 'tenancy', label: 'Tenancy' },
  { key: 'family', label: 'Family' },
  { key: 'employment', label: 'Employment' },
  { key: 'immigration', label: 'Immigration' },
];

// PLACEHOLDER CONTENT — swap for reviewed legal FAQ copy later. Structured as
// a typed array so content updates are a data edit, not a component rewrite.
interface FaqItem extends AccordionItemData {
  domain: DomainFilter;
}

const faqData: FaqItem[] = [
  { id: 'tenancy-1', domain: 'tenancy', question: 'Can my landlord evict me without notice?', answer: '[Placeholder] In most jurisdictions your landlord must give written notice with a valid reason. Requirements vary by city — submit a case for guidance specific to your situation.' },
  { id: 'tenancy-2', domain: 'tenancy', question: 'How long does my landlord have to return my deposit?', answer: '[Placeholder] Typically within a set number of days after move-out, though limits vary. A volunteer can review your lease and timeline.' },
  { id: 'tenancy-3', domain: 'tenancy', question: 'What counts as an uninhabitable rental unit?', answer: '[Placeholder] Issues like lack of heating, unsafe wiring, or pest infestations may qualify. Document the issue with photos and dates.' },
  { id: 'family-1', domain: 'family', question: 'How do I modify a custody arrangement?', answer: '[Placeholder] You generally need to show a significant change in circumstances. A volunteer can help you understand the process for your city.' },
  { id: 'family-2', domain: 'family', question: 'Do I need a lawyer to file for separation?', answer: '[Placeholder] Not always, but legal guidance helps avoid costly mistakes, especially around asset division and custody.' },
  { id: 'family-3', domain: 'family', question: 'What if the other parent won\'t follow the custody agreement?', answer: '[Placeholder] Document each instance. Enforcement options vary by jurisdiction — a volunteer can walk you through next steps.' },
  { id: 'employment-1', domain: 'employment', question: 'Was my termination wrongful?', answer: '[Placeholder] Termination tied to reporting a violation, discrimination, or retaliation may be unlawful. Share your timeline with a volunteer.' },
  { id: 'employment-2', domain: 'employment', question: 'How do I claim unpaid overtime?', answer: '[Placeholder] Keep records of hours worked. Many jurisdictions have a limited window to file a claim, so don\'t delay.' },
  { id: 'employment-3', domain: 'employment', question: 'Can my employer retaliate against me for a complaint?', answer: '[Placeholder] Retaliation for a good-faith complaint is generally prohibited. Document any adverse action that follows.' },
  { id: 'immigration-1', domain: 'immigration', question: 'My visa renewal was denied — can I appeal?', answer: '[Placeholder] Most denials come with an appeal window. Submit a case as soon as possible so a volunteer can review your timeline.' },
  { id: 'immigration-2', domain: 'immigration', question: 'What happens if my status expires while I wait on a decision?', answer: '[Placeholder] Rules vary widely by case type. A volunteer can help you understand your specific options.' },
  { id: 'immigration-3', domain: 'immigration', question: 'Can I work while my application is pending?', answer: '[Placeholder] This depends on your application type and current status. Get case-specific guidance from a volunteer.' },
];

export default function ResourcesPage() {
  const [searchParams] = useSearchParams();
  const domainParam = searchParams.get('domain') as DomainFilter | null;
  const [activeFilter, setActiveFilter] = useState<DomainFilter | null>(
    domainParam && DOMAIN_FILTERS.some((d) => d.key === domainParam) ? domainParam : null,
  );

  const visibleFaqs = activeFilter ? faqData.filter((item) => item.domain === activeFilter) : faqData;

  return (
    <div className="px-4 md:px-8 py-12 lg:py-16">
      <div className="max-w-4xl mx-auto space-y-8">
        <Reveal className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div>
            <h1 className="text-3xl leading-tight font-semibold text-content-primary mb-2">Resources & FAQ</h1>
            <p className="text-base text-content-secondary">
              General information organised by legal area. This isn't a substitute for advice on your specific case.
            </p>
          </div>
          <img
            src={IMAGES.resourcesLibrary.src}
            alt={IMAGES.resourcesLibrary.alt}
            width={IMAGES.resourcesLibrary.width}
            height={IMAGES.resourcesLibrary.height}
            className="w-full h-auto rounded-2xl shadow-md object-cover aspect-[3/2]"
            loading="lazy"
          />
        </Reveal>

        <Reveal delayMs={80} className="flex flex-wrap gap-2" role="group" aria-label="Filter by legal area">
          <button
            type="button"
            onClick={() => setActiveFilter(null)}
            className={cn(
              'px-3 py-1.5 rounded-full text-sm font-medium border transition-all duration-fast hover:scale-105',
              activeFilter === null
                ? 'bg-brand-primary text-content-inverse border-brand-primary'
                : 'bg-surface-raised text-content-body border-border-strong hover:bg-surface-hover',
            )}
          >
            All
          </button>
          {DOMAIN_FILTERS.map((domain) => (
            <button
              key={domain.key}
              type="button"
              onClick={() => setActiveFilter(domain.key)}
              className={cn(
                'px-3 py-1.5 rounded-full text-sm font-medium border transition-all duration-fast hover:scale-105',
                activeFilter === domain.key
                  ? 'bg-brand-primary text-content-inverse border-brand-primary'
                  : 'bg-surface-raised text-content-body border-border-strong hover:bg-surface-hover',
              )}
            >
              {domain.label}
            </button>
          ))}
        </Reveal>

        <Reveal delayMs={120}>
          <Accordion items={visibleFaqs} />
        </Reveal>

        <Reveal>
          <Card emphasized className="text-center">
            <h2 className="text-lg font-semibold text-content-primary mb-1">Can't find your answer?</h2>
            <p className="text-sm text-content-body mb-4">Submit a case and a volunteer will review your specific situation.</p>
            <Link to="/register">
              <Button className="hover:scale-105 active:scale-95 transition-transform duration-fast">Submit a case</Button>
            </Link>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
