import type { HTMLAttributes } from 'react';
import { useScrollReveal } from '@/lib/useScrollReveal';
import { cn } from '@/lib/cn';

export interface RevealProps extends HTMLAttributes<HTMLDivElement> {
  /** Stagger delay in ms — applied via inline transition-delay so groups can cascade. */
  delayMs?: number;
}

/** Fades + slides an element up into place the first time it scrolls into view. No-op under prefers-reduced-motion. */
export function Reveal({ delayMs = 0, className, style, children, ...props }: RevealProps) {
  const { ref, visible } = useScrollReveal<HTMLDivElement>();

  return (
    <div
      ref={ref}
      className={cn(
        'transition-all duration-slow ease-out-expo',
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6',
        className,
      )}
      style={{ transitionDelay: visible ? `${delayMs}ms` : undefined, ...style }}
      {...props}
    >
      {children}
    </div>
  );
}
