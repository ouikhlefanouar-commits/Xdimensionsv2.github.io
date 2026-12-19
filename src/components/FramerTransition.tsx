import React, { useEffect, useState } from 'react';

interface FramerTransitionProps {
  show: boolean;
  children: React.ReactNode;
  variant?: 'page' | 'modal' | 'hud';
  className?: string;
  durationMs?: number;
}

export const FramerTransition: React.FC<FramerTransitionProps> = ({
  show,
  children,
  variant = 'page',
  className = '',
  durationMs = 520,
}) => {
  const [rendered, setRendered] = useState(show);
  const [active, setActive] = useState(false);

  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    let timer = 0;

    if (show) {
      setRendered(true);
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setActive(true);
        });
      });
    } else {
      setActive(false);
      timer = window.setTimeout(() => {
        setRendered(false);
      }, durationMs);
    }

    return () => {
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      if (timer) window.clearTimeout(timer);
    };
  }, [show, durationMs]);

  if (!rendered) return null;

  const hiddenTransform =
    variant === 'modal'
      ? 'opacity-0 scale-[0.955] translate-y-4'
      : variant === 'hud'
      ? 'opacity-0 translate-y-2 scale-[0.99]'
      : 'opacity-0 scale-[1.02] translate-y-2';

  const visibleTransform = 'opacity-100 scale-100 translate-y-0';

  return (
    <div
      className={`${className} will-change-[transform,opacity] transition-all ${
        active ? visibleTransform : `${hiddenTransform} pointer-events-none`
      }`}
      style={{
        transitionDuration: `${durationMs}ms`,
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {children}
    </div>
  );
};
