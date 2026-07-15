// apps/web/tailwind.config.js
import defaultTheme from 'tailwindcss/defaultTheme';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', ...defaultTheme.fontFamily.sans],
      },
      colors: {
        // Semantic tokens — components use these, not palette names
        brand: {
          DEFAULT: 'rgb(var(--color-brand-primary) / <alpha-value>)',
          primary: 'rgb(var(--color-brand-primary) / <alpha-value>)',
          'primary-hover': 'rgb(var(--color-brand-primary-hover) / <alpha-value>)',
          'primary-active': 'rgb(var(--color-brand-primary-active) / <alpha-value>)',
          'primary-subtle': 'rgb(var(--color-brand-primary-subtle) / <alpha-value>)',
          'primary-muted': 'rgb(var(--color-brand-primary-muted) / <alpha-value>)',
        },
        surface: {
          page: 'rgb(var(--color-surface-page) / <alpha-value>)',
          raised: 'rgb(var(--color-surface-raised) / <alpha-value>)',
          sunken: 'rgb(var(--color-surface-sunken) / <alpha-value>)',
          hover: 'rgb(var(--color-surface-hover) / <alpha-value>)',
        },
        border: {
          DEFAULT: 'rgb(var(--color-border-default) / <alpha-value>)',
          strong: 'rgb(var(--color-border-strong) / <alpha-value>)',
          focus: 'rgb(var(--color-border-focus) / <alpha-value>)',
        },
        content: {
          primary: 'rgb(var(--color-text-primary) / <alpha-value>)',
          body: 'rgb(var(--color-text-body) / <alpha-value>)',
          secondary: 'rgb(var(--color-text-secondary) / <alpha-value>)',
          disabled: 'rgb(var(--color-text-disabled) / <alpha-value>)',
          inverse: 'rgb(var(--color-text-inverse) / <alpha-value>)',
          link: 'rgb(var(--color-text-link) / <alpha-value>)',
          'link-hover': 'rgb(var(--color-text-link-hover) / <alpha-value>)',
        },
        success: {
          fg: 'rgb(var(--color-success-fg) / <alpha-value>)',
          bg: 'rgb(var(--color-success-bg) / <alpha-value>)',
          solid: 'rgb(var(--color-success-solid) / <alpha-value>)',
        },
        warning: {
          fg: 'rgb(var(--color-warning-fg) / <alpha-value>)',
          bg: 'rgb(var(--color-warning-bg) / <alpha-value>)',
          solid: 'rgb(var(--color-warning-solid) / <alpha-value>)',
        },
        danger: {
          fg: 'rgb(var(--color-danger-fg) / <alpha-value>)',
          bg: 'rgb(var(--color-danger-bg) / <alpha-value>)',
          solid: 'rgb(var(--color-danger-solid) / <alpha-value>)',
        },
        info: {
          fg: 'rgb(var(--color-info-fg) / <alpha-value>)',
          bg: 'rgb(var(--color-info-bg) / <alpha-value>)',
          solid: 'rgb(var(--color-info-solid) / <alpha-value>)',
        },
        ai: {
          fg: 'rgb(var(--color-ai-fg) / <alpha-value>)',
          bg: 'rgb(var(--color-ai-bg) / <alpha-value>)',
          solid: 'rgb(var(--color-ai-solid) / <alpha-value>)',
        },
        // Status-specific tokens for the 7 case-state badges — see §7.1
        status: {
          new: { fg: 'rgb(var(--color-status-new-fg) / <alpha-value>)', bg: 'rgb(var(--color-status-new-bg) / <alpha-value>)' },
          triaged: { fg: 'rgb(var(--color-status-triaged-fg) / <alpha-value>)', bg: 'rgb(var(--color-status-triaged-bg) / <alpha-value>)' },
          assigned: { fg: 'rgb(var(--color-status-assigned-fg) / <alpha-value>)', bg: 'rgb(var(--color-status-assigned-bg) / <alpha-value>)' },
          'in-progress': { fg: 'rgb(var(--color-status-in-progress-fg) / <alpha-value>)', bg: 'rgb(var(--color-status-in-progress-bg) / <alpha-value>)' },
          'awaiting-citizen': { fg: 'rgb(var(--color-status-awaiting-citizen-fg) / <alpha-value>)', bg: 'rgb(var(--color-status-awaiting-citizen-bg) / <alpha-value>)' },
          resolved: { fg: 'rgb(var(--color-status-resolved-fg) / <alpha-value>)', bg: 'rgb(var(--color-status-resolved-bg) / <alpha-value>)' },
          closed: { fg: 'rgb(var(--color-status-closed-fg) / <alpha-value>)', bg: 'rgb(var(--color-status-closed-bg) / <alpha-value>)' },
        },
      },
      borderRadius: {
        // Tailwind's defaults are fine — no need to override; document mapping in §3.4
      },
      transitionDuration: {
        fast: '120ms',
        base: '200ms',
        slow: '320ms',
        slower: '480ms',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'in-expo': 'cubic-bezier(0.7, 0, 0.84, 0)',
      },
      zIndex: {
        header: '100',
        subheader: '90',
        dropdown: '1000',
        overlay: '1200',
        modal: '1300',
        toast: '1400',
        tooltip: '1500',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'fade-out': { from: { opacity: '1' }, to: { opacity: '0' } },
        'slide-in-up': { from: { transform: 'translateY(8px)', opacity: '0' }, to: { transform: 'translateY(0)', opacity: '1' } },
        'slide-in-down': { from: { transform: 'translateY(-8px)', opacity: '0' }, to: { transform: 'translateY(0)', opacity: '1' } },
        'scale-in': { from: { transform: 'scale(0.96)', opacity: '0' }, to: { transform: 'scale(1)', opacity: '1' } },
        'scale-in-centered': {
          from: { transform: 'translate(-50%, -50%) scale(0.96)', opacity: '0' },
          to: { transform: 'translate(-50%, -50%) scale(1)', opacity: '1' },
        },
        'pulse-subtle': { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.6' } },
      },
      animation: {
        'fade-in': 'fade-in 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-in-up': 'slide-in-up 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-in-down': 'slide-in-down 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'scale-in': 'scale-in 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'scale-in-centered': 'scale-in-centered 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'pulse-subtle': 'pulse-subtle 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [
    // No plugins required for MVP. If forms styling collides with our recipes,
    // consider @tailwindcss/forms with `strategy: 'class'` — evaluate at implementation.
  ],
};
