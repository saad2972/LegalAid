import { createContext, useContext, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface PageHeaderSlotContextValue {
  container: HTMLDivElement | null;
}

const PageHeaderSlotContext = createContext<PageHeaderSlotContextValue>({ container: null });

/** Renders in the persistent dashboard top bar; PageHeader portals its title/actions here. */
export function PageHeaderSlotProvider({ children }: { children: (slot: ReactNode) => ReactNode }) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const setRef = useRef((node: HTMLDivElement | null) => setContainer(node));

  return (
    <PageHeaderSlotContext.Provider value={{ container }}>
      {children(<div ref={setRef.current} className="min-w-0 flex-1" />)}
    </PageHeaderSlotContext.Provider>
  );
}

/** Portals children into the AppShell's persistent top header slot, or renders inline if no slot is mounted (e.g. in tests). */
export function PageHeaderPortal({ children }: { children: ReactNode }) {
  const { container } = useContext(PageHeaderSlotContext);
  if (!container) return <>{children}</>;
  return createPortal(children, container);
}
