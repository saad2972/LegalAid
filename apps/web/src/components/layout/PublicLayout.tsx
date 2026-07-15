import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Scale, Menu, X, ShieldAlert } from 'lucide-react';
import { Modal } from '@/components/ui';
import { cn } from '@/lib/cn';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Volunteer', to: '/volunteer' },
  { label: 'Resources', to: '/resources' },
];

const QUICK_EXIT_URL = 'https://www.google.com';

function navLinkClassName({ isActive }: { isActive: boolean }): string {
  return cn(
    'px-3 py-2 rounded-md text-sm font-medium transition-colors duration-fast',
    isActive ? 'text-brand-primary bg-brand-primary-subtle' : 'text-content-body hover:bg-surface-hover',
  );
}

function PrivacyPolicyModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Privacy Policy" size="lg">
      <div className="space-y-4 text-sm text-content-body">
        <p>
          LegalAid collects only the information needed to connect you with a volunteer and manage your case — your
          name, contact details, and the details of your legal problem.
        </p>
        <p>
          Information you share is visible only to volunteers and staff working on your case. We never sell your
          data or share it with third parties for marketing purposes.
        </p>
        <p>
          [Placeholder text — final privacy policy copy pending legal review.]
        </p>
      </div>
    </Modal>
  );
}

/** Safety escape hatch on the crisis page — click or ESC instantly leaves the site (IA §1.5-adjacent, user-safety pattern). */
function QuickExitButton() {
  const navigate = useNavigate();

  function exit() {
    window.location.href = QUICK_EXIT_URL;
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') exit();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  return (
    <button
      type="button"
      onClick={exit}
      aria-label="Quick exit — immediately leave this site (or press Escape)"
      className={cn(
        'inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-sm font-semibold',
        'bg-danger-solid text-white shadow-md',
        'hover:bg-rose-700 hover:scale-105 active:scale-95',
        'transition-all duration-fast',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-solid focus-visible:ring-offset-2',
      )}
    >
      <ShieldAlert className="w-4 h-4" aria-hidden="true" />
      Quick Exit (ESC)
    </button>
  );
}

export function PublicLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const location = useLocation();
  const isCrisisPage = location.pathname === '/crisis';

  return (
    <div className="min-h-screen bg-surface-page flex flex-col">
      <header className="h-16 px-4 md:px-8 grid grid-cols-[1fr_auto_1fr] items-center border-b border-border bg-surface-raised sticky top-0 z-header">
        <Link to="/" className="flex items-center gap-2 shrink-0 justify-self-start">
          <Scale className="w-6 h-6 text-brand-primary" aria-hidden="true" />
          <span className="text-lg font-semibold text-content-primary">LegalAid</span>
        </Link>

        {isCrisisPage ? (
          <div className="col-start-3 justify-self-end">
            <QuickExitButton />
          </div>
        ) : (
          <>
            <nav className="hidden md:flex items-center gap-1 justify-self-center">
              {NAV_LINKS.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.to === '/'} className={navLinkClassName}>
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="hidden md:flex items-center gap-2 justify-self-end">
              <Link
                to="/login"
                className="px-3 py-2 rounded-md text-sm font-medium text-content-body hover:bg-surface-hover"
              >
                Staff Portal
              </Link>
              <Link
                to="/#eligibility-check"
                className="inline-flex items-center justify-center h-10 px-4 text-sm font-medium rounded-lg bg-brand-primary text-content-inverse hover:bg-brand-primary-hover hover:scale-105 active:scale-95 transition-all duration-fast"
              >
                Get Legal Help Now
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileNavOpen}
              className="md:hidden col-start-3 justify-self-end p-2 -mr-2 rounded-md hover:bg-surface-hover"
            >
              {mobileNavOpen ? <X className="w-6 h-6" aria-hidden="true" /> : <Menu className="w-6 h-6" aria-hidden="true" />}
            </button>
          </>
        )}
      </header>

      {!isCrisisPage && mobileNavOpen && (
        <nav className="md:hidden border-b border-border bg-surface-raised px-4 py-3 flex flex-col gap-1">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={navLinkClassName}
              onClick={() => setMobileNavOpen(false)}
            >
              {link.label}
            </NavLink>
          ))}
          <Link
            to="/login"
            onClick={() => setMobileNavOpen(false)}
            className="px-3 py-2 rounded-md text-sm font-medium text-content-body hover:bg-surface-hover"
          >
            Staff Portal
          </Link>
          <Link
            to="/#eligibility-check"
            onClick={() => setMobileNavOpen(false)}
            className="mt-2 inline-flex items-center justify-center h-10 px-4 text-sm font-medium rounded-lg bg-brand-primary text-content-inverse"
          >
            Get Legal Help Now
          </Link>
        </nav>
      )}

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-surface-raised px-4 md:px-8 py-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-brand-primary" aria-hidden="true" />
            <span className="text-sm font-semibold text-content-primary">LegalAid</span>
          </div>
          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-content-secondary">
            <Link to="/about" className="hover:text-content-link">About</Link>
            <Link to="/resources" className="hover:text-content-link">Resources</Link>
            <Link to="/crisis" className="hover:text-content-link">Crisis Help</Link>
            <button type="button" onClick={() => setPrivacyOpen(true)} className="hover:text-content-link">
              Privacy Policy
            </button>
            <Link to="/login" className="hover:text-content-link">Staff Portal</Link>
          </nav>
        </div>
      </footer>

      <PrivacyPolicyModal open={privacyOpen} onOpenChange={setPrivacyOpen} />
    </div>
  );
}
