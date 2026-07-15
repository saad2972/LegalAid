import logo from './local-images/logo.png';
import hero from './local-images/hero.jpg';

export interface ImageAsset {
  src: string;
  alt: string; // mandatory — WCAG 2.2 AA (PRD §8.3)
  source: 'local' | 'unsplash';
  width?: number;
  height?: number; // set both when known — prevents CLS (NFR-P04)
}

export const IMAGES = {
  logo: { src: logo, alt: 'LegalAid — Justice Connect', source: 'local' },
  hero: { src: hero, alt: 'Volunteer lawyer consulting with a citizen', source: 'local' },
  emptyCases: {
    src: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=800&q=70',
    alt: 'Empty desk with notepad',
    source: 'unsplash',
    width: 800,
    height: 533,
  },
  marketingHero: {
    src: 'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1200&q=75',
    alt: 'Two people reviewing legal documents together at a desk',
    source: 'unsplash',
    width: 1200,
    height: 800,
  },
  aboutJourney: {
    src: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&w=1000&q=75',
    alt: 'Community advice session with a volunteer and client at a table',
    source: 'unsplash',
    width: 1000,
    height: 667,
  },
  volunteerHub: {
    src: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1000&q=75',
    alt: 'Volunteers collaborating around a laptop',
    source: 'unsplash',
    width: 1000,
    height: 667,
  },
  resourcesLibrary: {
    src: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1000&q=75',
    alt: 'Shelves of legal reference books in a library',
    source: 'unsplash',
    width: 1000,
    height: 667,
  },
  crisisSupport: {
    src: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1000&q=75',
    alt: 'A clean and calm office environment representing professional counseling support',
    source: 'unsplash',
    width: 1000,
    height: 667,
  },
  landingFeatures: {
    src: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1000&q=75',
    alt: 'A collaborative digital workplace showing team coordination and scheduling',
    source: 'unsplash',
    width: 1000,
    height: 667,
  },
  volunteerOnboarding: {
    src: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=75',
    alt: 'A diverse group of professional volunteers in a training workshop setting',
    source: 'unsplash',
    width: 1000,
    height: 667,
  },
} as const satisfies Record<string, ImageAsset>;

export type ImageKey = keyof typeof IMAGES;
