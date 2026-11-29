import { ApiError, errorMessage } from '../lib/api';
import { ButtonLink } from './Button';
import { useIsDemo } from './Demo';
import { ErrorState } from './States';

/**
 * When a document or link screen fails to load. A missing one (deleted, another account's, or from
 * an earlier demo, since each demo gets new ids) can't be retried, so it gets a way back instead.
 */
export function OwnerLoadError({
  kind,
  title,
  error,
  onRetry,
}: {
  kind: 'document' | 'link';
  title: string;
  error: unknown;
  onRetry: () => void;
}) {
  const isDemo = useIsDemo();
  if (error instanceof ApiError && error.status === 404) {
    return (
      <ErrorState
        title={`We can’t find this ${kind}`}
        message={
          isDemo
            ? `Each demo starts as a fresh copy with new addresses, so a ${kind} from an earlier demo doesn’t open in this one.`
            : `It may have been deleted, or it belongs to a different account.`
        }
      >
        <ButtonLink to="/documents" variant="secondary">
          Go to your documents
        </ButtonLink>
      </ErrorState>
    );
  }
  return <ErrorState title={title} message={errorMessage(error)} onRetry={onRetry} />;
}
