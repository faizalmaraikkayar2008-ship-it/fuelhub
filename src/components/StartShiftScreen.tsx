import React, { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
}

interface TrailDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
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

    const COLORS = ['#F59E0B', '#FBBF24', '#10B981', '#34D399'];
    const particleCount = Math.min(72, Math.max(36, Math.floor((width * height) / 18000)));
    const particles: Particle[] = Array.from({ length: particleCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.55,
      vy: (Math.random() - 0.5) * 0.55,
      radius: 1.4 + Math.random() * 2.1,
      color: COLORS[i % COLORS.length],
      alpha: 0.4 + Math.random() * 0.45,
    }));

    const trails: TrailDot[] = [];

    const pointer = {
      targetX: width * 0.5,
      targetY: height * 0.42,
      x: width * 0.5,
      y: height * 0.42,
      active: false,
      lastTrailX: width * 0.5,
      lastTrailY: height * 0.42,
    };

    const spawnTrail = (x: number, y: number) => {
      const dx = x - pointer.lastTrailX;
      const dy = y - pointer.lastTrailY;
      if (dx * dx + dy * dy < 16) return;
      pointer.lastTrailX = x;
      pointer.lastTrailY = y;

      for (let i = 0; i < 2; i++) {
        const isAmber = (trails.length + i) % 2 === 0;
        trails.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 0.9 - dx * 0.04,
          vy: (Math.random() - 0.5) * 0.9 - dy * 0.04,
          life: 1,
          maxLife: 24 + Math.random() * 14,
          radius: 1.8 + Math.random() * 2.4,
          color: isAmber ? '#F59E0B' : '#10B981',
        });
      }
      if (trails.length > 80) {
        trails.splice(0, trails.length - 80);
      }
    };

    const onPointerMove = (x: number, y: number) => {
      pointer.targetX = x;
      pointer.targetY = y;
      pointer.active = true;
      spawnTrail(x, y);
    };

    const handleMouseMove = (e: MouseEvent) => onPointerMove(e.clientX, e.clientY);
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) {
        onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const handleLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('mouseleave', handleLeave);

    let tick = 0;
    const render = () => {
      tick += 0.015;
      ctx.clearRect(0, 0, width, height);

      if (!pointer.active) {
        pointer.targetX = width * 0.5 + Math.cos(tick * 0.9) * Math.min(120, width * 0.18);
        pointer.targetY = height * 0.42 + Math.sin(tick * 1.1) * Math.min(80, height * 0.12);
      }

      pointer.x += (pointer.targetX - pointer.x) * 0.12;
      pointer.y += (pointer.targetY - pointer.y) * 0.12;

      const amberGlow = ctx.createRadialGradient(
        pointer.x,
        pointer.y,
        0,
        pointer.x,
        pointer.y,
        240
      );
      amberGlow.addColorStop(0, 'rgba(245, 158, 11, 0.22)');
      amberGlow.addColorStop(0.45, 'rgba(16, 185, 129, 0.11)');
      amberGlow.addColorStop(1, 'rgba(9, 13, 11, 0)');
      ctx.fillStyle = amberGlow;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 240, 0, Math.PI * 2);
      ctx.fill();

      const logoGlow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.38,
        10,
        width * 0.5,
        height * 0.38,
        260
      );
      logoGlow.addColorStop(0, 'rgba(16, 185, 129, 0.13)');
      logoGlow.addColorStop(0.6, 'rgba(245, 158, 11, 0.05)');
      logoGlow.addColorStop(1, 'rgba(9, 13, 11, 0)');
      ctx.fillStyle = logoGlow;
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.38, 260, 0, Math.PI * 2);
      ctx.fill();

      const connectDist = 125;
      const pointerDist = 175;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dxP = pointer.x - p.x;
        const dyP = pointer.y - p.y;
        const distSqP = dxP * dxP + dyP * dyP;

        if (distSqP < pointerDist * pointerDist && distSqP > 4) {
          const distP = Math.sqrt(distSqP);
          const force = (1 - distP / pointerDist) * 0.032;
          p.vx += (dxP / distP) * force;
          p.vy += (dyP / distP) * force;
        }

        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < connectDist * connectDist) {
            const opacity = (1 - Math.sqrt(dSq) / connectDist) * 0.22;
            ctx.strokeStyle =
              (i + j) % 2 === 0
                ? `rgba(245, 158, 11, ${opacity})`
                : `rgba(16, 185, 129, ${opacity})`;
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        if (distSqP < pointerDist * pointerDist) {
          const distP = Math.sqrt(distSqP);
          const lineAlpha = (1 - distP / pointerDist) * 0.38;
          ctx.strokeStyle =
            i % 2 === 0
              ? `rgba(245, 158, 11, ${lineAlpha})`
              : `rgba(16, 185, 129, ${lineAlpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (let i = trails.length - 1; i >= 0; i--) {
        const t = trails[i];
        t.x += t.vx;
        t.y += t.vy;
        t.life += 1;
        const progress = 1 - t.life / t.maxLife;
        if (progress <= 0) {
          trails.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = progress * 0.75;
        ctx.fillStyle = t.color;
        ctx.shadowColor = t.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius * progress, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  return (
    <div className="min-h-dvh bg-[#090D0B] text-white flex flex-col items-center justify-center px-5 py-10 relative overflow-hidden select-none">
      {/* Interactive Cursor-Following AI Particle Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
      />

      <div className="w-full max-w-md flex flex-col items-center text-center relative z-10">
        {/* Seamless Blended Custom /logo.png */}
        <div className="relative flex items-center justify-center mb-4">
          <div
            aria-hidden="true"
            className="absolute inset-4 rounded-full bg-gradient-to-tr from-[#10B981]/25 via-[#F59E0B]/20 to-transparent blur-2xl"
          />
          <img
            src="/logo.png"
            alt="Fuel Hub Logo"
            className="relative w-64 h-64 sm:w-72 sm:h-72 object-contain mix-blend-lighten [mask-image:radial-gradient(closest-side,black_76%,transparent_100%)]"
          />
        </div>

        <button
          type="button"
          onClick={startShift}
          className="mt-4 w-full max-w-xs py-4 px-6 rounded-2xl bg-gradient-to-r from-[#0F5132] via-[#126840] to-[#10B981] hover:brightness-110 active:scale-[0.985] text-white font-extrabold text-lg border border-emerald-400/30 shadow-[0_0_28px_rgba(16,185,129,0.35),0_0_16px_rgba(245,158,11,0.2)] transition-all flex items-center justify-center gap-3 cursor-pointer"
        >
          <span>Start Shift</span>
          <span className="w-7 h-7 rounded-full bg-[#F59E0B] text-slate-950 flex items-center justify-center shadow-[0_0_12px_rgba(245,158,11,0.7)]">
            <ArrowRight className="w-4 h-4 stroke-[2.6]" />
          </span>
        </button>
      </div>
    </div>
  );
};
