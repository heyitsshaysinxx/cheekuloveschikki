import React, { useEffect, useRef, useState } from 'react';
import {
  ANIMATION_SECONDS,
  DEFAULT_ANIMATION_SPEED,
  LoveTreeRenderer,
  formatCurrentDateIST,
  getElapsedBreakdown,
  progressAt,
  smooth,
} from '@/lib/loveTreeEngine';
import {
  LoveTreeSceneRenderer,
  SceneMetrics,
  computeSceneMetrics,
} from '@/lib/loveTreeScene';

/** Minimal soft heart SVG accent. */
const MinimalHeartIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
  </svg>
);

/** Minimal sakura blossom accent for the header divider. */
const MinimalBlossomIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M12 2c1.4 0 2.5 1.8 2.5 4.2 0 1.3-.5 2.5-1.2 3.3 1.1-.4 2.4-.5 3.6-.1 2.2.8 3.5 2.6 3.1 4-.4 1.3-2.3 1.9-4.5 1.2-1.2-.4-2.1-1.2-2.7-2.1.6 1 .9 2.3.7 3.6-.4 2.3-1.9 3.9-3.3 3.7-1.4-.2-2.2-2.1-1.8-4.4.2-1.3.9-2.4 1.7-3.1-1 .6-2.3 1-3.6.7-2.3-.5-3.9-2-3.6-3.4.3-1.4 2.2-2.2 4.5-1.7 1.3.3 2.4 1 3.1 1.9-.6-1-.9-2.3-.7-3.5C9.8 3.5 10.6 2 12 2z" />
  </svg>
);

/** Minimal sprout icon for the bottom-left growth indicator. */
const MinimalSproutIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 20h10" />
    <path d="M12 20v-9" />
    <path d="M12 11c0-4 3-7 7-7 0 4-3 7-7 7Z" fill="currentColor" fillOpacity="0.35" />
    <path d="M12 13c0-3.5-2.5-6-6-6 0 3.5 2.5 6 6 6Z" fill="currentColor" fillOpacity="0.35" />
  </svg>
);

/** Minimal calendar icon for the bottom-right IST date/time indicator. */
const MinimalCalendarIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="18" rx="3" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </svg>
);

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

/**
 * Dedicated full-screen Love Tree experience pairing the high-resolution
 * cherry blossom night background with the deterministic procedural tree,
 * live IST relationship counter, growth percentage, and current IST date/time.
 */
export const LoveTreePage: React.FC = () => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const treeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [growthText, setGrowthText] = useState<string>('0.0');

  // Live 1-second clock for the relationship counter and IST date/time
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Static HiDPI background canvas + lightweight FX canvas + throttled tree canvas
  useEffect(() => {
    const bgCanvas = bgCanvasRef.current;
    const fxCanvas = fxCanvasRef.current;
    const treeCanvas = treeCanvasRef.current;
    if (!bgCanvas || !fxCanvas || !treeCanvas) return;
    const bgCtx = bgCanvas.getContext('2d');
    const fxCtx = fxCanvas.getContext('2d');
    const treeCtx = treeCanvas.getContext('2d');
    if (!bgCtx || !fxCtx || !treeCtx) return;

    const sceneRenderer = new LoveTreeSceneRenderer();
    const treeRenderer = new LoveTreeRenderer();

    let metrics: SceneMetrics = computeSceneMetrics(
      window.innerWidth,
      window.innerHeight,
      window.devicePixelRatio || 1
    );

    const applyMetrics = () => {
      metrics = computeSceneMetrics(
        window.innerWidth,
        window.innerHeight,
        window.devicePixelRatio || 1
      );
      const targetBgW = Math.round(metrics.screenW * metrics.dpr);
      const targetBgH = Math.round(metrics.screenH * metrics.dpr);
      if (bgCanvas.width !== targetBgW || bgCanvas.height !== targetBgH) {
        bgCanvas.width = targetBgW;
        bgCanvas.height = targetBgH;
      }
      if (fxCanvas.width !== metrics.screenW || fxCanvas.height !== metrics.screenH) {
        fxCanvas.width = metrics.screenW;
        fxCanvas.height = metrics.screenH;
      }
      if (treeCanvas.width !== metrics.viewW || treeCanvas.height !== metrics.viewH) {
        treeCanvas.width = metrics.viewW;
        treeCanvas.height = metrics.viewH;
      }
      sceneRenderer.renderStaticBackgroundIfNeeded(bgCtx, metrics);
    };
    applyMetrics();

    const handleResize = () => applyMetrics();
    window.addEventListener('resize', handleResize);

    let animT = 0.0;
    let targetProgress = progressAt(Date.now());
    let lastFrameMs = performance.now();
    let lastGrowthLabel = '';
    let lastClockTickMs = Date.now();
    let rafId = 0;

    const frame = (nowPerf: number) => {
      const dt = Math.min((nowPerf - lastFrameMs) / 1000, 0.1);
      lastFrameMs = nowPerf;
      const wallNowMs = Date.now();

      // Advance 4X visual growth animation from seed (0) to real-time targetProgress
      if (animT < 1.0) {
        animT = Math.min(1.0, animT + (dt * DEFAULT_ANIMATION_SPEED) / ANIMATION_SECONDS);
      } else if (wallNowMs - lastClockTickMs >= 1000) {
        targetProgress = progressAt(wallNowMs);
        lastClockTickMs = wallNowMs;
      }

      const currentProgress = animT < 1.0 ? targetProgress * smooth(animT) : targetProgress;

      // Only trigger React state update when the formatted 0.1% label changes
      const nextGrowthLabel = (Math.floor(currentProgress * 1000 + 1e-6) / 10).toFixed(1);
      if (nextGrowthLabel !== lastGrowthLabel) {
        lastGrowthLabel = nextGrowthLabel;
        setGrowthText(nextGrowthLabel);
      }

      const clockSec = nowPerf / 1000;

      // 1. Static background draws ONLY when image loads or screen resizes
      sceneRenderer.renderStaticBackgroundIfNeeded(bgCtx, metrics);

      // 2. Lightweight star twinkles + sky petals at 1x screen resolution
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      sceneRenderer.renderAtmosphereOverlay(fxCtx, metrics, clockSec);

      // 3. Procedural cherry blossom tree (throttled rebuilds on mobile for smooth fps)
      treeCtx.clearRect(0, 0, metrics.viewW, metrics.viewH);
      const anchor = sceneRenderer.getTreeAnchor(metrics);
      treeRenderer.renderTreeAndDrifters(
        treeCtx,
        metrics.viewW,
        metrics.viewH,
        anchor.baseX,
        anchor.groundY,
        currentProgress,
        clockSec,
        metrics.isMobile ? 45 : 33
      );

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const elapsed = getElapsedBreakdown(nowMs);
  const growthPercent = growthText;
  const todayIST = formatCurrentDateIST(nowMs);

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#090616] select-none font-cute">
      {/* Layer 1: Static Full Native High-Resolution Background Plate (drawn once per resize) */}
      <canvas ref={bgCanvasRef} className="absolute inset-0 w-full h-full block" />

      {/* Layer 2: Lightweight Twinkle & Floating Petals Overlay */}
      <canvas ref={fxCanvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />

      {/* Layer 3: Procedural Cherry Blossom Tree Canvas */}
      <canvas
        ref={treeCanvasRef}
        className="absolute inset-0 w-full h-full block pointer-events-none"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Top Overlay: Cute & Minimal Glowing Heading + Live Relationship Timer */}
      <header className="relative z-10 flex flex-col items-center pt-5 sm:pt-7 md:pt-8 px-3 sm:px-6 text-center pointer-events-none">
        <div className="flex items-center justify-center gap-2.5 sm:gap-3.5">
          <MinimalHeartIcon className="w-4 h-4 sm:w-6 sm:h-6 text-[#ff8ab8] shrink-0 drop-shadow-[0_0_8px_rgba(255,110,168,0.8)]" />
          <h1
            className="font-cute font-bold text-[#ffd2e3] text-xl sm:text-3xl md:text-4xl tracking-[0.14em] uppercase leading-tight"
            style={{
              textShadow:
                '0 0 12px rgba(255, 130, 180, 0.75), 0 0 26px rgba(238, 79, 117, 0.45), 0 2px 4px rgba(14, 7, 28, 0.85)',
            }}
          >
            CHEEKU LOVES CHIKKI
          </h1>
          <MinimalHeartIcon className="w-4 h-4 sm:w-6 sm:h-6 text-[#ff8ab8] shrink-0 drop-shadow-[0_0_8px_rgba(255,110,168,0.8)]" />
        </div>

        {/* Delicate Blossom Divider */}
        <div className="flex items-center justify-center gap-2 mt-1.5 sm:mt-2 mb-1.5">
          <span className="h-[1px] w-12 sm:w-20 bg-gradient-to-r from-transparent to-[#ff9ec4]/65" />
          <MinimalBlossomIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#ffb6d2] drop-shadow-[0_0_6px_rgba(255,154,192,0.75)]" />
          <span className="h-[1px] w-12 sm:w-20 bg-gradient-to-l from-transparent to-[#ff9ec4]/65" />
        </div>

        {/* Minimal Glowing Pill Frame: Live Relationship Timer */}
        <div className="relative inline-flex items-center justify-center gap-2.5 sm:gap-3.5 px-5 sm:px-7 py-2 sm:py-2.5 rounded-full border border-[#ff8ab8]/55 bg-[#160b29]/60 backdrop-blur-sm shadow-[0_0_20px_rgba(238,79,117,0.28),inset_0_0_12px_rgba(255,150,195,0.1)] max-w-[94vw]">
          <MinimalHeartIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#ff9cc4] shrink-0" />

          <p className="font-cute font-semibold text-[#fff0f6] text-xs sm:text-sm md:text-base tracking-wide leading-snug">
            <span className="block sm:inline">
              Together for : {plural(elapsed.days, 'day')}, {plural(elapsed.hours, 'hour')},{' '}
            </span>
            <span className="block sm:inline">
              {plural(elapsed.minutes, 'minute')}, {plural(elapsed.seconds, 'second')}
            </span>
          </p>

          <MinimalHeartIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#ff9cc4] shrink-0" />
        </div>
      </header>

      {/* Bottom Indicators: Growth % (left) and Today's IST Date/Time (right) */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between px-4 sm:px-6 pb-3.5 sm:pb-4 pointer-events-none">
        <div
          className="inline-flex items-center gap-1.5 sm:gap-2 font-cute font-semibold text-xs sm:text-sm text-[#ffc6dc] tracking-wide"
          style={{ textShadow: '0 0 10px rgba(238, 79, 117, 0.65), 0 1px 3px rgba(9, 6, 22, 0.9)' }}
        >
          <MinimalSproutIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#9fe070] shrink-0" />
          <span>Growth: {growthPercent}%</span>
        </div>

        <div
          className="inline-flex items-center gap-1.5 sm:gap-2 font-cute font-semibold text-xs sm:text-sm text-[#ffc6dc] tracking-wide text-right"
          style={{ textShadow: '0 0 10px rgba(238, 79, 117, 0.65), 0 1px 3px rgba(9, 6, 22, 0.9)' }}
        >
          <MinimalCalendarIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#ff9ec4] shrink-0" />
          <span>Today: {todayIST}</span>
        </div>
      </div>
    </div>
  );
};
