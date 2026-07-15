import { Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { buttonBase, buttonSizes, buttonVariants } from '@/components/ui';
import { cn } from '@/lib/cn';

export default function NotFoundPage() {
  const user = useAuthStore((state) => state.user);

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="max-w-lg text-center">
        <Search className="w-16 h-16 text-content-secondary mx-auto mb-6" aria-hidden="true" />
        <h1 className="text-3xl leading-tight font-semibold text-content-primary mb-2">Not found.</h1>
        <p className="text-sm text-content-body mb-8">
          The page you're looking for doesn't exist or you don't have access to it.
        </p>
        <Link to={user ? '/dashboard' : '/login'} className={cn(buttonBase, buttonSizes.lg, buttonVariants.primary)}>
          {user ? 'Go to dashboard' : 'Go to sign in'}
        </Link>
      </div>
    </div>
  );
}
