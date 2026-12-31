/**
 * High-Resolution Reference Background Renderer for the Love Tree page.
 *
 * Renders the desktop (`/love-tree-desktop.jpg`) or mobile (`/love-tree-mobile.jpg`)
 * background plate at full native Retina/HiDPI resolution (`screenW * dpr`),
 * overlays subtle animated star twinkles and drifting pink petals, and provides
 * exact ground-clearing coordinates for the procedural cherry blossom tree layer.
 */

interface FloatingPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  tone: number;
  size: number;
}

interface StarTwinkle {
  x: number;
  y: number;
  phase: number;
  speed: number;
}

export interface SceneMetrics {
  screenW: number;
  screenH: number;
  dpr: number;
  viewW: number;
  viewH: number;
  baseX: number;
  groundY: number;
  isMobile: boolean;
}

const PETAL_COLORS = ['#f085aa', '#faa8c0', '#ffc4d0', '#ffe0e2'] as const;

function makeRng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    let t = (s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Computes responsive HiDPI background metrics + logical tree canvas dimensions.
 */
export function computeSceneMetrics(screenW: number, screenH: number, dpr = 1): SceneMetrics {
  const safeW = Math.max(320, screenW);
  const safeH = Math.max(420, screenH);
  const safeDpr = Math.min(2, Math.max(1, dpr));
  const isMobile = safeW < 768 || safeH > safeW * 1.15;

  if (isMobile) {
    // 390px logical width ensures the full-grown tree (~355px wide) fits inside mobile edges with padding
    const viewW = 390;
    const viewH = Math.max(540, Math.min(920, Math.round(viewW * (safeH / safeW))));
    const groundY = Math.round(viewH * 0.855);
    const baseX = Math.round(viewW / 2) + 20;
    return { screenW: safeW, screenH: safeH, dpr: safeDpr, viewW, viewH, baseX, groundY, isMobile: true };
  }

  const viewH = 380;
  const viewW = Math.max(440, Math.min(760, Math.round(viewH * (safeW / safeH))));
  const groundY = Math.round(viewH * 0.875);
  const baseX = Math.round(viewW / 2) + 16;
  return { screenW: safeW, screenH: safeH, dpr: safeDpr, viewW, viewH, baseX, groundY, isMobile: false };
}

/**
 * Renders the full-resolution background plate onto a HiDPI canvas without downscaling,
 * plus subtle animated star twinkles and floating cherry blossom petals.
 */
export class LoveTreeSceneRenderer {
  private desktopImg: HTMLImageElement;
  private mobileImg: HTMLImageElement;
  private desktopLoaded = false;
  private mobileLoaded = false;

  private bgCache: HTMLCanvasElement;
  private bgCtx: CanvasRenderingContext2D;
  private cachedKey = '';
  private cachedBaseX = 0;
  private cachedGroundY = 0;

  private twinkles: StarTwinkle[] = [];
  private petals: FloatingPetal[] = [];

  constructor() {
    this.bgCache = document.createElement('canvas');
    this.bgCtx = this.bgCache.getContext('2d')!;

    this.desktopImg = new Image();
    this.desktopImg.onload = () => {
      this.desktopLoaded = true;
      this.cachedKey = '';
    };
    this.desktopImg.src = '/love-tree-desktop.jpg';

    this.mobileImg = new Image();
    this.mobileImg.onload = () => {
      this.mobileLoaded = true;
      this.cachedKey = '';
    };
    this.mobileImg.src = '/love-tree-mobile.jpg';
  }

  /**
   * Returns `(baseX, groundY)` in logical tree-canvas coordinates synced to the background plate.
   */
  getTreeAnchor(metrics: SceneMetrics): { baseX: number; groundY: number } {
    this.ensureCache(metrics);
    return {
      baseX: this.cachedBaseX || metrics.baseX,
      groundY: this.cachedGroundY || metrics.groundY,
    };
  }

  private ensureCache(metrics: SceneMetrics) {
    const { screenW, screenH, dpr, viewW, viewH, isMobile } = metrics;
    const loaded = isMobile ? this.mobileLoaded : this.desktopLoaded;
    const targetW = Math.round(screenW * dpr);
    const targetH = Math.round(screenH * dpr);
    const key = `${targetW}x${targetH}:${viewW}x${viewH}:${isMobile ? 'm' : 'd'}:${loaded ? 1 : 0}`;
    if (this.cachedKey === key) return;

    this.bgCache.width = targetW;
    this.bgCache.height = targetH;
    const ctx = this.bgCtx;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.fillStyle = '#090616';
    ctx.fillRect(0, 0, targetW, targetH);

    const img = isMobile ? this.mobileImg : this.desktopImg;
    if (loaded && img.naturalWidth > 0 && img.naturalHeight > 0) {
      let scale: number;
      let drawW: number;
      let drawH: number;
      let drawX: number;
      let drawY: number;

      if (isMobile) {
        // Fit full width on mobile so the right-side moon and left-side lantern are never cropped
        scale = targetW / img.naturalWidth;
        drawW = targetW;
        drawH = img.naturalHeight * scale;
        drawX = 0;

        if (drawH >= targetH) {
          drawY = (targetH - drawH) * 0.65;
          ctx.drawImage(img, drawX, drawY, drawW, drawH);
        } else {
          // Anchor top corner branches to top edge and seamlessly extend foreground soil below
          drawY = 0;
          ctx.drawImage(img, drawX, drawY, drawW, drawH);

          const soilFade = ctx.createLinearGradient(0, drawH - 12, 0, targetH);
          soilFade.addColorStop(0, 'rgba(20, 11, 29, 0)');
          soilFade.addColorStop(0.15, '#140b1d');
          soilFade.addColorStop(1, '#0b0612');
          ctx.fillStyle = soilFade;
          ctx.fillRect(0, drawH - 12, targetW, targetH - (drawH - 12));
        }
      } else {
        scale = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight);
        drawW = img.naturalWidth * scale;
        drawH = img.naturalHeight * scale;
        drawX = (targetW - drawW) / 2;
        drawY = (targetH - drawH) * 0.72;
        ctx.drawImage(img, drawX, drawY, drawW, drawH);
      }

      // Map the image's center clearing into logical tree-canvas coordinates
      const normX = (drawX + drawW * 0.5) / targetW;
      const normGroundY = (drawY + drawH * (isMobile ? 0.855 : 0.875)) / targetH;
      this.cachedBaseX = Math.round(normX * viewW) + (isMobile ? 20 : 16);
      this.cachedGroundY = Math.round(normGroundY * viewH);
    } else {
      this.cachedBaseX = metrics.baseX;
      this.cachedGroundY = metrics.groundY;
    }

    const rng = makeRng(isMobile ? 918273 : 482910);
    const groundPx = Math.round((this.cachedGroundY / viewH) * targetH);

    this.twinkles = [];
    const twinkleCount = isMobile ? 28 : 42;
    for (let i = 0; i < twinkleCount; i++) {
      this.twinkles.push({
        x: Math.floor(rng() * targetW),
        y: Math.floor(rng() * (groundPx * 0.68)),
        phase: rng() * Math.PI * 2,
        speed: 1.5 + rng() * 2.2,
      });
    }

    this.petals = [];
    const petalCount = isMobile ? 14 : 20;
    for (let i = 0; i < petalCount; i++) {
      this.petals.push({
        x: rng() * targetW,
        y: rng() * groundPx,
        vx: (-16 - rng() * 20) * dpr,
        vy: (20 + rng() * 26) * dpr,
        phase: rng() * Math.PI * 2,
        tone: Math.floor(rng() * PETAL_COLORS.length),
        size: Math.round((rng() > 0.55 ? 4 : 3) * dpr),
      });
    }

    this.cachedKey = key;
  }

  /**
   * Draws the static background plate onto `staticCtx` only when dimensions/image load state change.
   * Returns true if a redraw occurred.
   */
  renderStaticBackgroundIfNeeded(
    staticCtx: CanvasRenderingContext2D,
    metrics: SceneMetrics
  ): boolean {
    const prevKey = this.cachedKey;
    this.ensureCache(metrics);
    if (prevKey === this.cachedKey) return false;

    staticCtx.clearRect(0, 0, staticCtx.canvas.width, staticCtx.canvas.height);
    staticCtx.imageSmoothingEnabled = true;
    staticCtx.imageSmoothingQuality = 'high';
    staticCtx.drawImage(this.bgCache, 0, 0);
    return true;
  }

  /**
   * Renders only lightweight twinkling stars and floating sky petals onto a transparent
   * overlay canvas (avoids copying the giant HiDPI background image 60 times/sec).
   */
  renderAtmosphereOverlay(
    overlayCtx: CanvasRenderingContext2D,
    metrics: SceneMetrics,
    clockSec: number
  ) {
    this.ensureCache(metrics);
    const ow = overlayCtx.canvas.width;
    const oh = overlayCtx.canvas.height;
    const scaleX = ow / this.bgCache.width;
    const scaleY = oh / this.bgCache.height;

    // Subtle twinkling stars
    const starSz = Math.max(1, Math.round(2 * scaleX));
    for (const t of this.twinkles) {
      const alpha = 0.12 + 0.5 * (0.5 + 0.5 * Math.sin(clockSec * t.speed + t.phase));
      overlayCtx.globalAlpha = alpha;
      overlayCtx.fillStyle = '#ffe6f2';
      overlayCtx.fillRect(Math.round(t.x * scaleX), Math.round(t.y * scaleY), starSz, starSz);
    }
    overlayCtx.globalAlpha = 1;

    // Gentle floating cherry blossom petals across the sky
    const groundPx = Math.round((this.cachedGroundY / metrics.viewH) * oh);
    const targetW = this.bgCache.width;
    const targetH = this.bgCache.height;
    for (const p of this.petals) {
      const rx =
        ((p.x + p.vx * clockSec + Math.sin(clockSec * 1.3 + p.phase) * 16 * metrics.dpr) % targetW +
          targetW) %
        targetW;
      const ry = ((p.y + p.vy * clockSec) % (this.cachedGroundY / metrics.viewH * targetH) + (this.cachedGroundY / metrics.viewH * targetH)) % (this.cachedGroundY / metrics.viewH * targetH);
      const x = rx * scaleX;
      const y = Math.min(groundPx, ry * scaleY);
      const r = Math.max(1.5, p.size * scaleX);
      overlayCtx.fillStyle = PETAL_COLORS[p.tone];
      overlayCtx.beginPath();
      overlayCtx.ellipse(
        x,
        y,
        r,
        r * 0.65,
        Math.sin(clockSec * 2 + p.phase) * 0.7,
        0,
        Math.PI * 2
      );
      overlayCtx.fill();
    }
  }
}
