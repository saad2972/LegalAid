import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { OfflineBanner } from './OfflineBanner';
import { useSocketStore } from '@/stores/socketStore';

function setOnLine(value: boolean) {
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, value });
}

describe('OfflineBanner', () => {
  afterEach(() => {
    cleanup();
    setOnLine(true);
    useSocketStore.getState().setStatus('connected');
  });

  it('renders nothing when online and the socket is connected', () => {
    setOnLine(true);
    useSocketStore.getState().setStatus('connected');

    const { container } = render(<OfflineBanner />);

    expect(container).toBeEmptyDOMElement();
  });

  it('appears when the socket status is disconnected', () => {
    setOnLine(true);
    useSocketStore.getState().setStatus('disconnected');

    render(<OfflineBanner />);

    expect(screen.getByRole('status')).toHaveTextContent("You're offline. Some features are unavailable.");
  });

  it('shows the reconnecting message when the socket status is reconnecting', () => {
    setOnLine(true);
    useSocketStore.getState().setStatus('reconnecting');

    render(<OfflineBanner />);

    expect(screen.getByRole('status')).toHaveTextContent("You're offline — reconnecting…");
  });

  it('shows the offline message when navigator.onLine is false, regardless of socket status', () => {
    setOnLine(false);
    useSocketStore.getState().setStatus('connected');

    render(<OfflineBanner />);

    expect(screen.getByRole('status')).toHaveTextContent("You're offline. Some features are unavailable.");
  });
});
