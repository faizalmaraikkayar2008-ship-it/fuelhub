import React, { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';

interface FireflyEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  speed: number;
  alpha: number;
  isCream: boolean;
}

interface SilkRibbon {
  yRatio: number;
  amp: number;
  freq: number;
  speed: number;
  phase: number;
  width: number;
  alpha: number;
  isCream: boolean;
}

interface TrailingEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  isCream: boolean;
}

export const StartShiftScreen: React.FC = () => {
  const { startShift } = useFuelHub();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const ribbons: SilkRibbon[] = [
      { yRatio: 0.24, amp: 46, freq: 0.0055, speed: 0.85, phase: 0.0, width: 2.6, alpha: 0.22, isCream: true },
      { yRatio: 0.34, amp: 58, freq: 0.0046, speed: -0.68, phase: 1.4, width: 1.9, alpha: 0.18, isCream: false },
      { yRatio: 0.46, amp: 64, freq: 0.0052, speed: 0.92, phase: 2.6, width: 3.1, alpha: 0.24, isCream: true },
      { yRatio: 0.58, amp: 52, freq: 0.0048, speed: -0.78, phase: 3.8, width: 2.1, alpha: 0.17, isCream: false },
      { yRatio: 0.72, amp: 44, freq: 0.0061, speed: 0.72, phase: 5.0, width: 2.4, alpha: 0.2, isCream: true },
    ];

    const fireflyCount = Math.min(48, Math.max(24, Math.floor((width * height) / 26000)));
    const fireflies: FireflyEmber[] = Array.from({ length: fireflyCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.42,
      vy: -0.15 - Math.random() * 0.35,
      radius: 2.2 + Math.random() * 4.5,
      phase: Math.random() * Math.PI * 2,
      speed: 0.02 + Math.random() * 0.025,
      alpha: 0.35 + Math.random() * 0.45,
      isCream: i % 3 !== 2,
    }));

    const trailEmbers: TrailingEmber[] = [];

    const pointer = {
      targetX: width * 0.5,
      targetY: height * 0.4,
      x: width * 0.5,
      y: height * 0.4,
      vx: 0,
      vy: 0,
      active: false,
      lastTrailX: width * 0.5,
      lastTrailY: height * 0.4,
    };

    const spawnTrailEmbers = (x: number, y: number, dx: number, dy: number) => {
      for (let i = 0; i < 2; i++) {
        trailEmbers.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 14,
          vx: -dx * 0.045 + (Math.random() - 0.5) * 0.85,
          vy: -dy * 0.045 - 0.25 + (Math.random() - 0.5) * 0.7,
          life: 0,
          maxLife: 32 + Math.random() * 18,
          radius: 2.4 + Math.random() * 3.8,
          isCream: i === 0 || Math.random() > 0.3,
        });
      }
      if (trailEmbers.length > 75) {
        trailEmbers.splice(0, trailEmbers.length - 75);
      }
    };

    const handleMove = (x: number, y: number) => {
      const dx = x - pointer.targetX;
      const dy = y - pointer.targetY;
      pointer.targetX = x;
      pointer.targetY = y;
      pointer.active = true;

      if (Math.hypot(x - pointer.lastTrailX, y - pointer.lastTrailY) > 10) {
        pointer.lastTrailX = x;
        pointer.lastTrailY = y;
        spawnTrailEmbers(x, y, dx, dy);
      }
    };

    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX, e.clientY);
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) {
        handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const onLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('mouseleave', onLeave);

    let tick = 0;

    const render = () => {
      tick += 0.016;

      // Deep Maroon canvas backdrop with subtle depth vignette (#560B0B -> #3B0606 edges)
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.4,
        20,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.85
      );
      bgGrad.addColorStop(0, '#560B0B');
      bgGrad.addColorStop(0.65, '#4A0909');
      bgGrad.addColorStop(1, '#3B0606');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      if (!pointer.active) {
        pointer.targetX =
          width * 0.5 + Math.cos(tick * 0.72) * Math.min(150, width * 0.22);
        pointer.targetY =
          height * 0.42 + Math.sin(tick * 0.95) * Math.min(95, height * 0.14);
      }

      const prevX = pointer.x;
      const prevY = pointer.y;
      pointer.x += (pointer.targetX - pointer.x) * 0.085;
      pointer.y += (pointer.targetY - pointer.y) * 0.085;
      pointer.vx = pointer.x - prevX;
      pointer.vy = pointer.y - prevY;

      // Soft warm champagne aura behind center logo
      const logoAura = ctx.createRadialGradient(
        width * 0.5,
        height * 0.39,
        12,
        width * 0.5,
        height * 0.39,
        260
      );
      logoAura.addColorStop(0, 'rgba(234, 210, 172, 0.16)');
      logoAura.addColorStop(0.55, 'rgba(163, 168, 162, 0.06)');
      logoAura.addColorStop(1, 'rgba(86, 11, 11, 0)');
      ctx.fillStyle = logoAura;
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.39, 260, 0, Math.PI * 2);
      ctx.fill();

      // Magnetic fluid halo gracefully following pointer
      const haloRadius = 210 + Math.sin(tick * 2.1) * 14;
      const fluidHalo = ctx.createRadialGradient(
        pointer.x,
        pointer.y,
        0,
        pointer.x,
        pointer.y,
        haloRadius
      );
      fluidHalo.addColorStop(0, 'rgba(234, 210, 172, 0.26)');
      fluidHalo.addColorStop(0.35, 'rgba(163, 168, 162, 0.12)');
      fluidHalo.addColorStop(0.7, 'rgba(234, 210, 172, 0.04)');
      fluidHalo.addColorStop(1, 'rgba(86, 11, 11, 0)');
      ctx.fillStyle = fluidHalo;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // Silky flowing Champagne Cream & Metallic Silver light ribbons (NO grids)
      const segments = 22;
      for (let r = 0; r < ribbons.length; r++) {
        const rb = ribbons[r];
        const baseY = height * rb.yRatio;
        const pts: { x: number; y: number }[] = [];

        for (let s = 0; s <= segments; s++) {
          const px = (s / segments) * (width + 80) - 40;
          const wave =
            Math.sin(px * rb.freq + tick * rb.speed + rb.phase) * rb.amp +
            Math.cos(px * rb.freq * 0.55 - tick * rb.speed * 0.7) * (rb.amp * 0.45);

          const dx = px - pointer.x;
          const dy = baseY + wave - pointer.y;
          const dist = Math.hypot(dx, dy);
          let swirlY = 0;
          let swirlX = 0;
          if (dist < 240 && dist > 1) {
            const pull = Math.pow(1 - dist / 240, 2);
            // Smooth liquid silk swirl around pointer
            swirlY = -dy * pull * 0.42 + Math.sin(tick * 2.4 + r) * pull * 16;
            swirlX = (pointer.vx * 1.4 - dx * 0.05) * pull;
          }

          pts.push({
            x: px + swirlX,
            y: baseY + wave + swirlY,
          });
        }

        // Outer soft silk glow stroke
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = rb.isCream
          ? `rgba(234, 210, 172, ${rb.alpha})`
          : `rgba(163, 168, 162, ${rb.alpha})`;
        ctx.lineWidth = rb.width * 2.6;
        ctx.shadowColor = rb.isCream ? '#EAD2AC' : '#A3A8A2';
        ctx.shadowBlur = 18;

        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let s = 1; s < pts.length - 1; s++) {
          const xc = (pts[s].x + pts[s + 1].x) * 0.5;
          const yc = (pts[s].y + pts[s + 1].y) * 0.5;
          ctx.quadraticCurveTo(pts[s].x, pts[s].y, xc, yc);
        }
        ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
        ctx.stroke();

        // Inner bright silk core filament
        ctx.shadowBlur = 0;
        ctx.strokeStyle = rb.isCream
          ? `rgba(234, 210, 172, ${rb.alpha * 1.65})`
          : `rgba(163, 168, 162, ${rb.alpha * 1.5})`;
        ctx.lineWidth = rb.width * 0.65;
        ctx.stroke();
        ctx.restore();
      }

      // Glowing bokeh firefly embers swirling gracefully around pointer
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i];
        f.phase += f.speed;

        const dx = pointer.x - f.x;
        const dy = pointer.y - f.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 220 && dist > 6) {
          const influence = (1 - dist / 220) * 0.032;
          // Gentle orbital swirl + soft magnetic pull
          f.vx += (dx / dist) * influence * 0.65 - (dy / dist) * influence * 0.75;
          f.vy += (dy / dist) * influence * 0.65 + (dx / dist) * influence * 0.75;
        }

        f.vx *= 0.985;
        f.vy *= 0.985;
        f.x += f.vx + Math.sin(f.phase) * 0.32;
        f.y += f.vy + Math.cos(f.phase * 0.8) * 0.22;

        if (f.x < -20) f.x = width + 20;
        if (f.x > width + 20) f.x = -20;
        if (f.y < -20) f.y = height + 20;
        if (f.y > height + 20) f.y = -20;

        const twinkle = 0.55 + 0.45 * Math.sin(f.phase * 1.6);
        const alpha = f.alpha * twinkle;
        const colorRgb = f.isCream ? '234, 210, 172' : '163, 168, 162';

        // Soft bokeh halo
        const bokeh = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * 3.2);
        bokeh.addColorStop(0, `rgba(${colorRgb}, ${alpha * 0.9})`);
        bokeh.addColorStop(0.45, `rgba(${colorRgb}, ${alpha * 0.28})`);
        bokeh.addColorStop(1, `rgba(${colorRgb}, 0)`);
        ctx.fillStyle = bokeh;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Crisp bright ember core
        ctx.fillStyle = `rgba(${colorRgb}, ${Math.min(1, alpha * 1.25)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pointer trailing bokeh embers
      for (let i = trailEmbers.length - 1; i >= 0; i--) {
        const t = trailEmbers[i];
        t.x += t.vx;
        t.y += t.vy;
        t.life += 1;
        const progress = 1 - t.life / t.maxLife;
        if (progress <= 0) {
          trailEmbers.splice(i, 1);
          continue;
        }

        const colorRgb = t.isCream ? '234, 210, 172' : '163, 168, 162';
        const emberGlow = ctx.createRadialGradient(
          t.x,
          t.y,
          0,
          t.x,
          t.y,
          t.radius * 2.8 * progress
        );
        emberGlow.addColorStop(0, `rgba(${colorRgb}, ${progress * 0.9})`);
        emberGlow.addColorStop(0.5, `rgba(${colorRgb}, ${progress * 0.3})`);
        emberGlow.addColorStop(1, `rgba(${colorRgb}, 0)`);
        ctx.fillStyle = emberGlow;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius * 2.8 * progress, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <div className="min-h-dvh bg-[#560B0B] text-[#EAD2AC] flex flex-col items-center justify-center px-5 py-10 relative overflow-hidden select-none">
      {/* Interactive Liquid Silk & Golden Firefly Aura Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
      />

      <div className="w-full max-w-md flex flex-col items-center text-center relative z-10">
        {/* Seamless Blended /fuelhub-logo.png on Deep Maroon (#560B0B) */}
        <div className="relative flex items-center justify-center mb-5">
          <div
            aria-hidden="true"
            className="absolute inset-6 rounded-full bg-gradient-to-tr from-[#EAD2AC]/25 via-[#A3A8A2]/15 to-transparent blur-2xl"
          />
          <img
            src="/fuelhub-logo.png"
            alt="Fuel Hub Logo"
            className="relative w-64 h-64 sm:w-72 sm:h-72 object-contain [mask-image:radial-gradient(closest-side,black_70%,transparent_98%)]"
          />
        </div>

        {/* Sleek Elevated Warm Cream (#EAD2AC) Button with Deep Maroon (#560B0B) Bold Text */}
        <button
          type="button"
          onClick={startShift}
          className="mt-3 w-full max-w-xs py-4 px-6 rounded-2xl bg-gradient-to-r from-[#EAD2AC] via-[#F2DFBE] to-[#EAD2AC] hover:brightness-105 active:scale-[0.985] text-[#560B0B] font-black text-lg tracking-wide border border-white/40 shadow-[0_12px_32px_rgba(0,0,0,0.35),0_0_24px_rgba(234,210,172,0.3)] transition-all flex items-center justify-center gap-3 cursor-pointer"
        >
          <span>Start Shift</span>
          <span className="w-7 h-7 rounded-full bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center shadow-sm">
            <ArrowRight className="w-4 h-4 stroke-[2.8]" />
          </span>
        </button>
      </div>
    </div>
  );
};
