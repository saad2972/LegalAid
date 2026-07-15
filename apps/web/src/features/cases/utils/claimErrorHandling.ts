import { useNavigate } from 'react-router-dom';
import { toast } from '@/components/ui';
import { getErrorEnvelope } from '@/utils/errors';

const RACE_CODES = new Set(['CASE_ALREADY_CLAIMED', 'VERSION_CONFLICT']);

// Two volunteers can see the same TRIAGED case in their queue at once — only
// one claim succeeds. Both the claim mutation's error and a stale
// `volunteer_queue_case` notification link land here to the same effect:
// tell the volunteer someone beat them to it and send them back to the pool.
export function useClaimErrorHandler() {
  const navigate = useNavigate();
  return (error: unknown): boolean => {
    const envelope = getErrorEnvelope(error);
    if (envelope && RACE_CODES.has(envelope.code)) {
      toast.error('This case has already been claimed by another advocate.');
      navigate('/citizen-cases');
      return true;
    }
    return false;
  };
}
