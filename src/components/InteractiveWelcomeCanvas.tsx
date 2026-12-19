import React, { useEffect, useRef } from 'react';

interface InteractiveWelcomeCanvasProps {
  pointerRef: React.MutableRefObject<{
    x: number;
    y: number;
    active: boolean;
    vx: number;
    vy: number;
  }>;
  burstQueueRef: React.MutableRefObject<Array<{ x: number; y: number }>>;
}

interface Particle {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  phase: number;
  isStar: boolean;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

interface BrushStroke {
  angle: number;
  offsetX: number;
  offsetY: number;
  lengthRatio: number;
  width: number;
  color: string;
  highlight: string;
  alpha: number;
  depth: number;
  phase: number;
  bristles: number[];
}

export const InteractiveWelcomeCanvas: React.FC<InteractiveWelcomeCanvasProps> = ({
  pointerRef,
  burstQueueRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    // Offscreen cache for static radial navy backdrop + diagonal impasto brushstrokes
    const bgCache = document.createElement('canvas');
    const bgCtx = bgCache.getContext('2d');

    const strokes: BrushStroke[] = [
      {
        angle: -0.62,
        offsetX: 0.14,
        offsetY: 0.28,
        lengthRatio: 0.85,
        width: 115,
        color: '#161F34',
        highlight: '#29385B',
        alpha: 0.72,
        depth: 0.4,
        phase: 0.1,
        bristles: [-0.35, -0.14, 0.08, 0.29],
      },
      {
        angle: -0.58,
        offsetX: 0.84,
        offsetY: 0.18,
        lengthRatio: 0.78,
        width: 130,
        color: '#D5C6AE',
        highlight: '#E8DCC8',
        alpha: 0.22,
        depth: 0.8,
        phase: 1.2,
        bristles: [-0.38, -0.18, 0.02, 0.22, 0.4],
      },
      {
        angle: -0.64,
        offsetX: 0.86,
        offsetY: 0.74,
        lengthRatio: 0.92,
        width: 148,
        color: '#E8DCC8',
        highlight: '#F3EBDC',
        alpha: 0.18,
        depth: 0.9,
        phase: 2.3,
        bristles: [-0.4, -0.2, 0.0, 0.2, 0.38],
      },
      {
        angle: -0.6,
        offsetX: 0.74,
        offsetY: 0.56,
        lengthRatio: 0.76,
        width: 82,
        color: '#C6A75E',
        highlight: '#DFC37C',
        alpha: 0.28,
        depth: 1.15,
        phase: 3.1,
        bristles: [-0.3, -0.05, 0.2],
      },
      {
        angle: -0.56,
        offsetX: 0.22,
        offsetY: 0.84,
        lengthRatio: 0.7,
        width: 92,
        color: '#C6A75E',
        highlight: '#DFC37C',
        alpha: 0.16,
        depth: 0.95,
        phase: 4.0,
        bristles: [-0.28, 0.0, 0.26],
      },
      {
        angle: -0.63,
        offsetX: 0.16,
        offsetY: 0.62,
        lengthRatio: 0.65,
        width: 78,
        color: '#E8DCC8',
        highlight: '#F2E9DA',
        alpha: 0.12,
        depth: 0.7,
        phase: 5.2,
        bristles: [-0.26, 0.08, 0.3],
      },
    ];

    const rebuildBgCache = () => {
      bgCache.width = Math.max(1, Math.floor(width * dpr));
      bgCache.height = Math.max(1, Math.floor(height * dpr));
      if (!bgCtx) return;
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const bgGrad = bgCtx.createRadialGradient(
        width * 0.5,
        height * 0.42,
        24,
        width * 0.5,
        height * 0.45,
        Math.max(width, height) * 0.88,
      );
      bgGrad.addColorStop(0, '#273556');
      bgGrad.addColorStop(0.46, '#1F2A44');
      bgGrad.addColorStop(1, '#12192B');
      bgCtx.fillStyle = bgGrad;
      bgCtx.fillRect(0, 0, width, height);

      for (const s of strokes) {
        const cx = s.offsetX * width;
        const cy = s.offsetY * height;
        const len = Math.max(width, height) * s.lengthRatio;

        bgCtx.save();
        bgCtx.translate(cx, cy);
        bgCtx.rotate(s.angle);

        const swathGrad = bgCtx.createLinearGradient(-len * 0.5, 0, len * 0.5, 0);
        swathGrad.addColorStop(0, 'rgba(31,42,68,0)');
        swathGrad.addColorStop(0.18, s.color);
        swathGrad.addColorStop(0.55, s.highlight);
        swathGrad.addColorStop(0.84, s.color);
        swathGrad.addColorStop(1, 'rgba(31,42,68,0)');

        bgCtx.globalAlpha = s.alpha;
        bgCtx.fillStyle = swathGrad;
        bgCtx.beginPath();
        bgCtx.roundRect(-len * 0.5, -s.width * 0.5, len, s.width, s.width * 0.45);
        bgCtx.fill();

        bgCtx.strokeStyle = s.highlight;
        bgCtx.lineCap = 'round';
        for (const b of s.bristles) {
          bgCtx.globalAlpha = s.alpha * 0.42;
          bgCtx.lineWidth = Math.max(1.5, s.width * 0.055);
          bgCtx.beginPath();
          bgCtx.moveTo(-len * 0.42, b * s.width);
          bgCtx.bezierCurveTo(
            -len * 0.12,
            b * s.width + Math.sin(b * 4) * 5,
            len * 0.16,
            b * s.width - Math.cos(b * 4) * 5,
            len * 0.42,
            b * s.width,
          );
          bgCtx.stroke();
        }
        bgCtx.restore();
      }
    };

    const resize = () => {
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildBgCache();
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const paletteColors = ['#C6A75E', '#E8DCC8', '#DFC37C', '#B6974E'];
    const particles: Particle[] = Array.from({ length: 52 }, (_, i) => {
      const bx = Math.random();
      const by = Math.random();
      return {
        x: bx * width,
        y: by * height,
        baseX: bx,
        baseY: by,
        vx: (Math.random() - 0.5) * 0.24,
        vy: (Math.random() - 0.5) * 0.24,
        size: i % 5 === 0 ? 3.2 + Math.random() * 2.0 : 1.1 + Math.random() * 1.9,
        color: paletteColors[i % paletteColors.length],
        alpha: 0.3 + Math.random() * 0.52,
        phase: Math.random() * Math.PI * 2,
        isStar: i % 7 === 0,
      };
    });

    const ripples: Ripple[] = [];
    let smoothPx = width * 0.5;
    let smoothPy = height * 0.44;
    const startTime = performance.now();

    const drawFourPointStar = (
      x: number,
      y: number,
      r: number,
      color: string,
      alpha: number,
    ) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y);
      ctx.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
      ctx.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y);
      ctx.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r);
      ctx.closePath();
      ctx.fill();
    };

    const render = (now: number) => {
      const t = (now - startTime) * 0.001;
      const ptr = pointerRef.current;
      const targetX = ptr.active ? ptr.x : width * (0.5 + Math.sin(t * 0.35) * 0.16);
      const targetY = ptr.active ? ptr.y : height * (0.42 + Math.cos(t * 0.28) * 0.12);

      smoothPx += (targetX - smoothPx) * 0.1;
      smoothPy += (targetY - smoothPy) * 0.1;

      // Consume queued click/logo burst waves
      while (burstQueueRef.current.length > 0) {
        const b = burstQueueRef.current.shift()!;
        ripples.push({
          x: b.x,
          y: b.y,
          r: 8,
          maxR: Math.max(width, height) * 0.4,
          alpha: 0.65,
          color: '#C6A75E',
        });
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const dx = p.x - b.x;
          const dy = p.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 78400 && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const impulse = (1 - dist / 280) * 5.2;
            p.vx += (dx / dist) * impulse;
            p.vy += (dy / dist) * impulse;
          }
        }
      }

      // 1. Single fast blit of cached navy + impasto brushstroke canvas
      ctx.globalAlpha = 1;
      ctx.drawImage(bgCache, 0, 0, width, height);

      // 2. Soft Gold & Warm Beige localized cursor halo (tiny clipped fill instead of full screen!)
      const haloR = 230;
      const halo = ctx.createRadialGradient(smoothPx, smoothPy, 4, smoothPx, smoothPy, haloR);
      halo.addColorStop(0, ptr.active ? 'rgba(198,167,94,0.22)' : 'rgba(198,167,94,0.11)');
      halo.addColorStop(0.5, 'rgba(232,220,200,0.05)');
      halo.addColorStop(1, 'rgba(31,42,68,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(smoothPx - haloR, smoothPy - haloR, haloR * 2, haloR * 2);

      // 3. Lightweight constellation particles (zero per-particle save/restore)
      ctx.strokeStyle = '#C6A75E';
      ctx.lineWidth = 0.85;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const homeX = p.baseX * width + Math.sin(t * 0.4 + p.phase) * 16;
        const homeY = p.baseY * height + Math.cos(t * 0.35 + p.phase) * 14;

        p.vx += (homeX - p.x) * 0.003;
        p.vy += (homeY - p.y) * 0.003;

        const dx = p.x - smoothPx;
        const dy = p.y - smoothPy;
        const distSq = dx * dx + dy * dy;
        let dist = 9999;
        if (distSq < 36100 && distSq > 1) {
          dist = Math.sqrt(distSq);
          const force = ((190 - dist) / 190) * (ptr.active ? 0.45 : 0.12);
          p.vx += (dx / dist) * force * 0.7 - (dy / dist) * force * 0.4;
          p.vy += (dy / dist) * force * 0.7 + (dx / dist) * force * 0.4;
        }

        p.vx *= 0.92;
        p.vy *= 0.92;
        p.x += p.vx;
        p.y += p.vy;

        if (ptr.active && dist < 170) {
          ctx.globalAlpha = (1 - dist / 170) * 0.25;
          ctx.beginPath();
          ctx.moveTo(smoothPx, smoothPy);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }

        const pulse = 0.74 + 0.26 * Math.sin(t * 1.9 + p.phase);
        const proximityGlow = dist < 170 ? (1 - dist / 170) * 0.32 : 0;

        if (p.isStar) {
          drawFourPointStar(
            p.x,
            p.y,
            p.size * (1.2 + proximityGlow),
            p.color,
            Math.min(1, p.alpha * pulse + proximityGlow),
          );
        } else {
          ctx.globalAlpha = Math.min(1, p.alpha * pulse + proximityGlow);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 + proximityGlow * 0.35), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Expanding click ripples
      ctx.lineWidth = 1.5;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 5.4;
        rp.alpha *= 0.96;
        if (rp.alpha < 0.015 || rp.r > rp.maxR) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = rp.alpha;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [pointerRef, burstQueueRef]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none [transform:translateZ(0)]"
      aria-hidden="true"
    />
  );
};
