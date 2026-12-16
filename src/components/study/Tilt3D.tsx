import { useRef, type ElementType, type ReactNode } from 'react';

interface TiltProps {
  as?: 'div' | 'article' | 'section';
  className?: string;
  max?: number;
  children: ReactNode;
  'aria-live'?: 'polite' | 'off' | 'assertive';
}

/**
 * Gives a panel a subtle 3D tilt that follows the mouse (desktop only).
 * Skips touch input and honours prefers-reduced-motion.
 */
export default function Tilt({ as = 'div', className = '', max = 3, children, ...rest }: TiltProps) {
  const ref = useRef<HTMLElement | null>(null);
  const Tag = as as ElementType;
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const move = (e: React.PointerEvent) => {
    if (reduced || e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.setProperty('--ry', `${(px * max * 2).toFixed(2)}deg`);
    ref.current.style.setProperty('--rx', `${(-py * max * 2).toFixed(2)}deg`);
    ref.current.style.setProperty('--gx', `${((px + 0.5) * 100).toFixed(1)}%`);
    ref.current.style.setProperty('--gy', `${((py + 0.5) * 100).toFixed(1)}%`);
  };
  const leave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };
  return (
    <Tag ref={ref} className={`tilt3d ${className}`} onPointerMove={move} onPointerLeave={leave} {...rest}>
      {children}
    </Tag>
  );
}
