import { useEffect, useRef } from 'react';

interface UsePinchGestureProps {
  containerRef: React.RefObject<HTMLElement>;
  onPinch: (scaleMultiplier: number) => void;
  enabled: boolean;
}

/**
 * Attaches two-finger touch pinch and trackpad Ctrl+Wheel zoom gestures
 * to a container element while preventing full-page viewport zoom.
 */
export function usePinchGesture({ containerRef, onPinch, enabled }: UsePinchGestureProps) {
  const onPinchRef = useRef(onPinch);
  onPinchRef.current = onPinch;

  const startDistanceRef = useRef<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !enabled) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        startDistanceRef.current = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      } else {
        startDistanceRef.current = null;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && startDistanceRef.current !== null && startDistanceRef.current > 0) {
        // Prevent full-page mobile browser viewport zoom
        if (e.cancelable) {
          e.preventDefault();
        }

        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const currentDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

        if (currentDist > 0) {
          const ratio = currentDist / startDistanceRef.current;
          onPinchRef.current(ratio);
          // Update startDistance continuously for silky smooth scaling
          startDistanceRef.current = currentDist;
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        startDistanceRef.current = null;
      }
    };

    // Trackpad pinch-to-zoom (fires as wheel event with ctrlKey)
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault();
        // Zoom in/out depending on deltaY
        const zoomDelta = e.deltaY < 0 ? 1.05 : 0.95;
        onPinchRef.current(zoomDelta);
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('wheel', onWheel);
    };
  }, [containerRef, enabled]);
}
