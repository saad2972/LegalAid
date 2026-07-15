import type { ReactNode } from 'react';
import { Scale } from 'lucide-react';
import { Card } from '@/components/ui';

export interface AuthCardProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export function AuthCard({ title, description, children }: AuthCardProps) {
  return (
    <div className="min-h-screen bg-surface-page flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md animate-fade-in">
        <div className="flex items-center justify-center gap-2 mb-6">
          <Scale className="w-6 h-6 text-brand-primary" aria-hidden="true" />
          <span className="text-lg font-semibold text-content-primary">LegalAid</span>
        </div>
        <Card>
          <h1 className="text-3xl leading-tight font-semibold text-content-primary mb-1">{title}</h1>
          {description && <p className="text-sm text-content-secondary mb-6">{description}</p>}
          {children}
        </Card>
      </div>
    </div>
  );
}
