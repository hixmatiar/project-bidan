import React, { useEffect } from 'react';
import { ReactLenis, useLenis } from 'lenis/react';
import 'lenis/dist/lenis.css';

interface SmoothScrollProviderProps {
  children: React.ReactNode;
  activeViewKey?: string;
}

function ScrollResetWatcher({ activeViewKey }: { activeViewKey?: string }) {
  const lenis = useLenis();

  useEffect(() => {
    if (!activeViewKey) return;
    if (lenis) {
      lenis.scrollTo(0, { immediate: true, force: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [activeViewKey, lenis]);

  return null;
}

function shouldPreventLenis(node: HTMLElement): boolean {
  if (
    node.hasAttribute('data-lenis-prevent') ||
    node.tagName === 'TEXTAREA' ||
    node.tagName === 'SELECT'
  ) {
    return true;
  }

  const style = window.getComputedStyle(node);
  const zIndex = Number.parseInt(style.zIndex || '0', 10);

  // Cegah halaman belakang ikut bergulir ketika pengguna menggulir di dalam modal / drawer overlay fixed
  if (style.position === 'fixed' && !Number.isNaN(zIndex) && zIndex >= 500) {
    return true;
  }

  return false;
}

export const SmoothScrollProvider: React.FC<SmoothScrollProviderProps> = ({
  children,
  activeViewKey
}) => {
  return (
    <ReactLenis
      root
      options={{
        autoRaf: true,
        lerp: 0.1,
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1,
        allowNestedScroll: true,
        autoToggle: true,
        stopInertiaOnNavigate: true,
        respectReducedMotion: true,
        anchors: {
          offset: -80
        },
        prevent: shouldPreventLenis
      }}
    >
      <ScrollResetWatcher activeViewKey={activeViewKey} />
      {children}
    </ReactLenis>
  );
};
