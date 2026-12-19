import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';
import { getStrings } from '../utils/i18n';
import { WelcomeOnboardingModal } from './WelcomeOnboardingModal';

const WELCOME_FLAG_KEY = 'fuelhub_has_welcomed_v1';

function hasCompletedFirstWelcome(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      window.localStorage.getItem(WELCOME_FLAG_KEY) === 'true'
    );
  } catch {
    return false;
  }
}

function markFirstWelcomeDone(): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(WELCOME_FLAG_KEY, 'true');
    }
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

interface FuelBubble {
  x: number;
  y: number;
  vy: number;
  radius: number;
  wobblePhase: number;
  wobbleSpeed: number;
  wobbleAmp: number;
  alpha: number;
  isCream: boolean;
}

interface NozzleSpark {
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
  const { state, startShift } = useFuelHub();
  const t = getStrings(state.language);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);

  const handleStartShiftClick = () => {
    if (!hasCompletedFirstWelcome()) {
      setShowWelcomeModal(true);
      return;
    }
    startShift();
  };

  const handleAgreeWelcome = () => {
    markFirstWelcomeDone();
    setShowWelcomeModal(false);
    startShift();
  };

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

    // Ambient Rising Fuel Droplets / Micro-Bubbles inside gauge glass
    const bubbleCount = Math.min(54, Math.max(26, Math.floor((width * height) / 22000)));
    const bubbles: FuelBubble[] = Array.from({ length: bubbleCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: 0.35 + Math.random() * 0.75,
      radius: 1.8 + Math.random() * 4.2,
      wobblePhase: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.015 + Math.random() * 0.025,
      wobbleAmp: 0.25 + Math.random() * 0.55,
      alpha: 0.25 + Math.random() * 0.45,
      isCream: i % 3 !== 2,
    }));

    const sparks: NozzleSpark[] = [];

    const pointer = {
      targetX: width * 0.5,
      targetY: height * 0.38,
      x: width * 0.5,
      y: height * 0.38,
      speed: 0,
      angle: -Math.PI * 0.35,
      gaugeRotation: 0,
      active: false,
      lastSparkX: width * 0.5,
      lastSparkY: height * 0.38,
    };

    const emitSparks = (x: number, y: number, dx: number, dy: number, burst = false) => {
      const count = burst ? 8 : 3;
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const kick = burst ? 1.6 + Math.random() * 2.2 : 0.6 + Math.random() * 1.4;
        sparks.push({
          x: x + Math.cos(theta) * (burst ? 18 : 8),
          y: y + Math.sin(theta) * (burst ? 18 : 8),
          vx: Math.cos(theta) * kick - dx * 0.05,
          vy: Math.sin(theta) * kick - dy * 0.05 - 0.35,
          life: 0,
          maxLife: 24 + Math.random() * 18,
          radius: 1.5 + Math.random() * 2.4,
          isCream: i % 3 !== 2,
        });
      }
      if (sparks.length > 90) {
        sparks.splice(0, sparks.length - 90);
      }
    };

    const handleMove = (x: number, y: number) => {
      const dx = x - pointer.targetX;
      const dy = y - pointer.targetY;
      pointer.targetX = x;
      pointer.targetY = y;
      pointer.active = true;

      const stepDist = Math.hypot(x - pointer.lastSparkX, y - pointer.lastSparkY);
      if (stepDist > 8) {
        pointer.lastSparkX = x;
        pointer.lastSparkY = y;
        emitSparks(x, y, dx, dy, false);
      }
    };

    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX, e.clientY);
    const onMouseDown = (e: MouseEvent) => {
      handleMove(e.clientX, e.clientY);
      emitSparks(e.clientX, e.clientY, 0, 0, true);
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) {
        const { clientX, clientY } = e.touches[0];
        handleMove(clientX, clientY);
        emitSparks(clientX, clientY, 0, 0, true);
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
    window.addEventListener('mousedown', onMouseDown, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('mouseleave', onLeave);

    let tick = 0;

    const render = () => {
      tick += 0.018;

      // Solid Deep Maroon background (#560B0C)
      ctx.fillStyle = '#560B0C';
      ctx.fillRect(0, 0, width, height);

      if (!pointer.active) {
        pointer.targetX =
          width * 0.5 + Math.cos(tick * 0.7) * Math.min(130, width * 0.2);
        pointer.targetY =
          height * 0.39 + Math.sin(tick * 0.95) * Math.min(85, height * 0.12);
      }

      const prevX = pointer.x;
      const prevY = pointer.y;
      pointer.x += (pointer.targetX - pointer.x) * 0.13;
      pointer.y += (pointer.targetY - pointer.y) * 0.13;

      const moveDx = pointer.x - prevX;
      const moveDy = pointer.y - prevY;
      const instantSpeed = Math.hypot(moveDx, moveDy);
      pointer.speed = pointer.speed * 0.85 + instantSpeed * 0.15;
      pointer.gaugeRotation += 0.008 + Math.min(0.08, pointer.speed * 0.0045);

      if (instantSpeed > 0.4) {
        const targetAngle = Math.atan2(moveDy, moveDx);
        pointer.angle = targetAngle;
      }

      // Soft ambient cream halo behind center logo
      const logoGlow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.38,
        10,
        width * 0.5,
        height * 0.38,
        250
      );
      logoGlow.addColorStop(0, 'rgba(234, 210, 172, 0.15)');
      logoGlow.addColorStop(0.55, 'rgba(163, 168, 162, 0.05)');
      logoGlow.addColorStop(1, 'rgba(86, 11, 12, 0)');
      ctx.fillStyle = logoGlow;
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.38, 250, 0, Math.PI * 2);
      ctx.fill();

      // 1. Ambient Rising Fuel Droplets / Micro-Bubbles
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        b.wobblePhase += b.wobbleSpeed;

        // Gentle magnetic repulsion/swirl around nozzle gauge
        const dx = b.x - pointer.x;
        const dy = b.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        let pushX = 0;
        let pushY = 0;
        if (dist < 130 && dist > 1) {
          const factor = (1 - dist / 130) * 1.4;
          pushX = (dx / dist) * factor;
          pushY = (dy / dist) * factor;
        }

        b.y -= b.vy;
        b.x += Math.sin(b.wobblePhase) * b.wobbleAmp + pushX;
        b.y += pushY * 0.4;

        if (b.y < -16) {
          b.y = height + 16;
          b.x = Math.random() * width;
        }
        if (b.x < -16) b.x = width + 16;
        if (b.x > width + 16) b.x = -16;

        const rgb = b.isCream ? '234, 210, 172' : '163, 168, 162';
        const glowRadius = b.radius * 2.8;
        const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, glowRadius);
        grad.addColorStop(0, `rgba(${rgb}, ${b.alpha * 0.55})`);
        grad.addColorStop(0.55, `rgba(${rgb}, ${b.alpha * 0.16})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(b.x, b.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        // Crisp droplet rim + tiny specular highlight
        ctx.strokeStyle = `rgba(${rgb}, ${b.alpha * 0.85})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = `rgba(${rgb}, ${Math.min(1, b.alpha * 1.15)})`;
        ctx.beginPath();
        ctx.arc(
          b.x - b.radius * 0.3,
          b.y - b.radius * 0.3,
          Math.max(0.7, b.radius * 0.25),
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // 2. Interactive Fuel Dispenser Gauge Arcs & Tick Marks around Pointer
      const energyBoost = Math.min(1, pointer.speed / 14);
      const gaugeScale = pointer.active ? 1 + energyBoost * 0.16 : 0.92;
      const outerR = 76 * gaugeScale;
      const midR = 56 * gaugeScale;
      const innerR = 36 * gaugeScale;

      // Soft gauge glow behind pointer
      const pointerHalo = ctx.createRadialGradient(
        pointer.x,
        pointer.y,
        0,
        pointer.x,
        pointer.y,
        outerR * 1.85
      );
      pointerHalo.addColorStop(
        0,
        `rgba(234, 210, 172, ${pointer.active ? 0.24 : 0.12})`
      );
      pointerHalo.addColorStop(0.5, 'rgba(163, 168, 162, 0.08)');
      pointerHalo.addColorStop(1, 'rgba(86, 11, 12, 0)');
      ctx.fillStyle = pointerHalo;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, outerR * 1.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(pointer.x, pointer.y);

      // Outer Fuel Meter Gauge Arcs (Warm Cream #EAD2AC)
      ctx.save();
      ctx.rotate(pointer.gaugeRotation);
      ctx.strokeStyle = `rgba(234, 210, 172, ${0.32 + energyBoost * 0.45})`;
      ctx.lineWidth = 1.6;
      ctx.shadowColor = '#EAD2AC';
      ctx.shadowBlur = 12;

      for (let a = 0; a < 3; a++) {
        const startA = (a * Math.PI * 2) / 3 + 0.18;
        const endA = startA + Math.PI * 0.46;
        ctx.beginPath();
        ctx.arc(0, 0, outerR, startA, endA);
        ctx.stroke();
      }

      // Outer radial fuel gauge tick marks
      const outerTicks = 24;
      for (let t = 0; t < outerTicks; t++) {
        const ta = (t / outerTicks) * Math.PI * 2;
        const isMajor = t % 4 === 0;
        const r1 = outerR - (isMajor ? 9 : 5);
        const r2 = outerR - 1;
        ctx.strokeStyle = isMajor
          ? `rgba(234, 210, 172, ${0.55 + energyBoost * 0.35})`
          : `rgba(163, 168, 162, ${0.35 + energyBoost * 0.35})`;
        ctx.lineWidth = isMajor ? 1.6 : 0.95;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ta) * r1, Math.sin(ta) * r1);
        ctx.lineTo(Math.cos(ta) * r2, Math.sin(ta) * r2);
        ctx.stroke();
      }
      ctx.restore();

      // Counter-rotating Middle Metallic Silver Gauge Ring (#A3A8A2)
      ctx.save();
      ctx.rotate(-pointer.gaugeRotation * 1.35);
      ctx.strokeStyle = `rgba(163, 168, 162, ${0.38 + energyBoost * 0.42})`;
      ctx.lineWidth = 1.4;
      ctx.shadowColor = '#A3A8A2';
      ctx.shadowBlur = 10;

      for (let a = 0; a < 2; a++) {
        const startA = a * Math.PI + 0.25;
        const endA = startA + Math.PI * 0.72;
        ctx.beginPath();
        ctx.arc(0, 0, midR, startA, endA);
        ctx.stroke();
      }

      const midTicks = 16;
      for (let t = 0; t < midTicks; t++) {
        const ta = (t / midTicks) * Math.PI * 2;
        ctx.strokeStyle = `rgba(234, 210, 172, ${0.3 + energyBoost * 0.4})`;
        ctx.lineWidth = t % 2 === 0 ? 1.2 : 0.75;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ta) * (midR - 5), Math.sin(ta) * (midR - 5));
        ctx.lineTo(Math.cos(ta) * midR, Math.sin(ta) * midR);
        ctx.stroke();
      }
      ctx.restore();

      // Inner Sweeping Fuel Gauge Arc & Needle
      ctx.save();
      ctx.rotate(pointer.angle + Math.sin(tick * 2) * 0.12);
      ctx.strokeStyle = `rgba(234, 210, 172, ${0.48 + energyBoost * 0.45})`;
      ctx.lineWidth = 1.8;
      ctx.shadowColor = '#EAD2AC';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, innerR, -Math.PI * 0.55, Math.PI * 0.55);
      ctx.stroke();

      // Gauge needle tip
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(innerR + 12, 0);
      ctx.stroke();

      ctx.fillStyle = '#EAD2AC';
      ctx.beginPath();
      ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();

      // 3. Magnetic Nozzle Sparks trailing the pointer
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.96;
        sp.vy *= 0.96;
        sp.life += 1;

        const progress = 1 - sp.life / sp.maxLife;
        if (progress <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        const rgb = sp.isCream ? '234, 210, 172' : '163, 168, 162';
        ctx.save();
        ctx.globalAlpha = progress * 0.92;
        ctx.fillStyle = `rgba(${rgb}, 1)`;
        ctx.shadowColor = sp.isCream ? '#EAD2AC' : '#A3A8A2';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.radius * progress, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <div className="min-h-dvh bg-[#560B0C] text-[#EAD2AC] flex flex-col items-center justify-center px-5 py-10 relative overflow-hidden select-none">
      {/* Interactive Petrol-Pump Gauge & Rising Fuel Droplets Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
      />

      <div className="w-full max-w-md flex flex-col items-center text-center relative z-10">
        {/* Seamless Blended /maroon-logo.png on Deep Maroon (#560B0C) */}
        <div className="relative flex items-center justify-center mb-2">
          <div
            aria-hidden="true"
            className="absolute inset-6 rounded-full bg-gradient-to-tr from-[#EAD2AC]/25 via-[#A3A8A2]/15 to-transparent blur-2xl"
          />
          <img
            src="/maroon-logo.png"
            alt="Fuel Hub - Fuel Calculator & Pump Calculator Logo"
            className="relative w-64 h-64 sm:w-72 sm:h-72 object-contain [mask-image:radial-gradient(closest-side,black_70%,transparent_98%)]"
          />
        </div>

        <p className="mb-4 text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#EAD2AC]/85">
          Fuel Calculator &amp; Pump Calculator
        </p>

        {/* Sleek Warm Cream (#EAD2AC) Button with Deep Maroon (#560B0B) Bold Text */}
        <button
          type="button"
          onClick={handleStartShiftClick}
          className="mt-3 w-full max-w-xs py-4 px-6 rounded-2xl bg-gradient-to-r from-[#EAD2AC] via-[#F2DFBE] to-[#EAD2AC] hover:brightness-105 active:scale-[0.985] text-[#560B0B] font-black text-lg tracking-wide border border-white/40 shadow-[0_12px_32px_rgba(0,0,0,0.35),0_0_24px_rgba(234,210,172,0.3)] transition-all flex items-center justify-center gap-3 cursor-pointer"
        >
          <span>{t.startShift}</span>
          <span className="w-7 h-7 rounded-full bg-[#560B0B] text-[#EAD2AC] flex items-center justify-center shadow-sm">
            <ArrowRight className="w-4 h-4 stroke-[2.8]" />
          </span>
        </button>

        {/* Subtle SEO Landing Description */}
        <footer className="mt-8 max-w-sm text-center px-2">
          <h1 className="text-[11px] font-bold tracking-wide text-[#EAD2AC]/80">
            Fuel Calculator &amp; Petrol Pump Shift Management App
          </h1>
          <p className="mt-1 text-[10px] leading-relaxed text-[#A3A8A2]/80">
            Free petrol &amp; diesel meter reading, lorry credit accounts, oil sales, Paytm, expenses &amp; cash denomination calculator in English &amp; தமிழ்.
          </p>
        </footer>
      </div>

      {/* First-Time-Only Onboarding Modal */}
      <WelcomeOnboardingModal
        isOpen={showWelcomeModal}
        onAgreeAndContinue={handleAgreeWelcome}
      />
    </div>
  );
};
