import React, { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { useFuelHub } from '../context/FuelHubContext';

interface GridNode {
  baseX: number;
  baseY: number;
  col: number;
  row: number;
  x: number;
  y: number;
  energy: number;
}

interface MagneticRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  speed: number;
  isLime: boolean;
}

interface CometPoint {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  size: number;
  isLime: boolean;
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

    let nodes: GridNode[] = [];
    let cols = 0;
    let rows = 0;
    const hexSpacing = 54;
    const rowHeight = hexSpacing * 0.866;

    const buildMesh = () => {
      nodes = [];
      cols = Math.ceil(width / hexSpacing) + 3;
      rows = Math.ceil(height / rowHeight) + 3;
      for (let r = 0; r < rows; r++) {
        const offsetX = r % 2 === 1 ? hexSpacing * 0.5 : 0;
        for (let c = 0; c < cols; c++) {
          const baseX = (c - 1) * hexSpacing + offsetX;
          const baseY = (r - 1) * rowHeight;
          nodes.push({
            baseX,
            baseY,
            col: c,
            row: r,
            x: baseX,
            y: baseY,
            energy: 0,
          });
        }
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildMesh();
    };

    resize();

    const ripples: MagneticRipple[] = [];
    const cometTrail: CometPoint[] = [];

    const pointer = {
      targetX: width * 0.5,
      targetY: height * 0.4,
      x: width * 0.5,
      y: height * 0.4,
      prevX: width * 0.5,
      prevY: height * 0.4,
      active: false,
      lastRippleX: width * 0.5,
      lastRippleY: height * 0.4,
      lastRippleAt: 0,
    };

    const spawnRipple = (x: number, y: number, strong = false) => {
      ripples.push({
        x,
        y,
        radius: 6,
        maxRadius: strong ? 240 : 170,
        alpha: strong ? 0.85 : 0.55,
        speed: strong ? 4.4 : 3.2,
        isLime: ripples.length % 3 !== 2,
      });
      if (ripples.length > 18) {
        ripples.shift();
      }
    };

    const spawnComet = (x: number, y: number, dx: number, dy: number) => {
      for (let i = 0; i < 2; i++) {
        cometTrail.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          vx: -dx * 0.08 + (Math.random() - 0.5) * 0.9,
          vy: -dy * 0.08 + (Math.random() - 0.5) * 0.9,
          life: 0,
          maxLife: 24 + Math.random() * 14,
          size: 2.2 + Math.random() * 2.4,
          isLime: i === 0 || Math.random() > 0.35,
        });
      }
      if (cometTrail.length > 90) {
        cometTrail.splice(0, cometTrail.length - 90);
      }
    };

    const handlePointerMove = (x: number, y: number) => {
      const dx = x - pointer.targetX;
      const dy = y - pointer.targetY;
      pointer.targetX = x;
      pointer.targetY = y;
      pointer.active = true;

      if (dx * dx + dy * dy > 10) {
        spawnComet(x, y, dx, dy);
      }

      const now = performance.now();
      const distSinceRipple = Math.hypot(
        x - pointer.lastRippleX,
        y - pointer.lastRippleY
      );
      if (distSinceRipple > 65 && now - pointer.lastRippleAt > 110) {
        pointer.lastRippleX = x;
        pointer.lastRippleY = y;
        pointer.lastRippleAt = now;
        spawnRipple(x, y, false);
      }
    };

    const onMouseMove = (e: MouseEvent) => handlePointerMove(e.clientX, e.clientY);
    const onMouseDown = (e: MouseEvent) => {
      handlePointerMove(e.clientX, e.clientY);
      spawnRipple(e.clientX, e.clientY, true);
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) {
        const { clientX, clientY } = e.touches[0];
        handlePointerMove(clientX, clientY);
        spawnRipple(clientX, clientY, true);
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const onMouseLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('mouseleave', onMouseLeave);

    let tick = 0;
    const magneticRadius = 195;

    const getNode = (r: number, c: number): GridNode | null => {
      if (r < 0 || r >= rows || c < 0 || c >= cols) return null;
      return nodes[r * cols + c] || null;
    };

    const drawLink = (a: GridNode, b: GridNode | null) => {
      if (!b) return;
      const energy = Math.max(a.energy, b.energy);
      const wave =
        0.5 + 0.5 * Math.sin((a.baseX + b.baseY) * 0.014 - tick * 2.2);

      if (energy > 0.14) {
        const limeMix = Math.min(1, (energy - 0.14) * 1.35);
        const r = Math.round(9 + (184 - 9) * limeMix);
        const g = Math.round(62 + (242 - 62) * limeMix);
        const bl = Math.round(120 + (0 - 120) * limeMix);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${0.26 + energy * 0.62})`;
        ctx.lineWidth = 1 + energy * 1.35;
      } else {
        ctx.strokeStyle = `rgba(9, 62, 120, ${0.2 + wave * 0.22})`;
        ctx.lineWidth = 0.9;
      }

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    };

    const render = () => {
      tick += 0.018;

      // Solid Midnight Black canvas fill
      ctx.fillStyle = '#0B0B0C';
      ctx.fillRect(0, 0, width, height);

      if (!pointer.active) {
        pointer.targetX =
          width * 0.5 + Math.cos(tick * 0.85) * Math.min(135, width * 0.2);
        pointer.targetY =
          height * 0.39 + Math.sin(tick * 1.1) * Math.min(90, height * 0.14);
      }

      pointer.prevX = pointer.x;
      pointer.prevY = pointer.y;
      pointer.x += (pointer.targetX - pointer.x) * 0.14;
      pointer.y += (pointer.targetY - pointer.y) * 0.14;

      // Ambient Royal Blue aura behind the center logo
      const logoAura = ctx.createRadialGradient(
        width * 0.5,
        height * 0.38,
        15,
        width * 0.5,
        height * 0.38,
        300
      );
      logoAura.addColorStop(0, 'rgba(9, 62, 120, 0.34)');
      logoAura.addColorStop(0.55, 'rgba(184, 242, 0, 0.06)');
      logoAura.addColorStop(1, 'rgba(11, 11, 12, 0)');
      ctx.fillStyle = logoAura;
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.38, 300, 0, Math.PI * 2);
      ctx.fill();

      // Magnetic energy pulse glow at pointer
      const pointerGlow = ctx.createRadialGradient(
        pointer.x,
        pointer.y,
        0,
        pointer.x,
        pointer.y,
        magneticRadius * 1.15
      );
      pointerGlow.addColorStop(0, 'rgba(184, 242, 0, 0.24)');
      pointerGlow.addColorStop(0.38, 'rgba(9, 62, 120, 0.26)');
      pointerGlow.addColorStop(1, 'rgba(11, 11, 12, 0)');
      ctx.fillStyle = pointerGlow;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, magneticRadius * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Update Cyber Energy Wave & Magnetic Grid Distortion
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const waveX = Math.sin(n.baseY * 0.02 + tick * 1.8) * 3.5;
        const waveY = Math.cos(n.baseX * 0.018 - tick * 1.6) * 3.5;

        const dx = n.baseX - pointer.x;
        const dy = n.baseY - pointer.y;
        const dist = Math.hypot(dx, dy);

        let distortX = 0;
        let distortY = 0;
        let localEnergy = 0;

        if (dist < magneticRadius && dist > 0.001) {
          const factor = 1 - dist / magneticRadius;
          const smoothFactor = factor * factor;
          const pulse = Math.sin(dist * 0.07 - tick * 4.5) * 6 * factor;
          const push = smoothFactor * 24 + pulse;
          distortX = (dx / dist) * push;
          distortY = (dy / dist) * push;
          localEnergy = Math.max(localEnergy, smoothFactor);
        }

        // Apply active magnetic ripple wave boost
        for (let r = 0; r < ripples.length; r++) {
          const rp = ripples[r];
          const rDist = Math.hypot(n.baseX - rp.x, n.baseY - rp.y);
          const ringDiff = Math.abs(rDist - rp.radius);
          if (ringDiff < 34 && rDist > 0.001) {
            const ringPower = (1 - ringDiff / 34) * rp.alpha;
            distortX += ((n.baseX - rp.x) / rDist) * ringPower * 10;
            distortY += ((n.baseY - rp.y) / rDist) * ringPower * 10;
            localEnergy = Math.max(localEnergy, ringPower * 0.9);
          }
        }

        n.x = n.baseX + waveX + distortX;
        n.y = n.baseY + waveY + distortY;
        n.energy = n.energy * 0.85 + localEnergy * 0.15;
      }

      // Draw Hexagonal Energy Mesh
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const node = getNode(r, c);
          if (!node) continue;
          drawLink(node, getNode(r, c + 1));
          drawLink(node, getNode(r + 1, c));
          if (r % 2 === 1) {
            drawLink(node, getNode(r + 1, c + 1));
          } else {
            drawLink(node, getNode(r + 1, c - 1));
          }
        }
      }

      // Draw glowing intersection vertices
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.energy > 0.12) {
          ctx.save();
          ctx.fillStyle =
            n.energy > 0.35
              ? `rgba(184, 242, 0, ${0.4 + n.energy * 0.6})`
              : `rgba(9, 62, 120, ${0.4 + n.energy * 0.6})`;
          ctx.shadowColor = n.energy > 0.35 ? '#B8F200' : '#093E78';
          ctx.shadowBlur = n.energy > 0.35 ? 10 : 6;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 1.3 + n.energy * 1.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Update & draw expanding Magnetic Ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += rp.speed;
        rp.alpha *= 0.965;
        if (rp.radius >= rp.maxRadius || rp.alpha < 0.03) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = rp.isLime
          ? `rgba(184, 242, 0, ${rp.alpha})`
          : `rgba(9, 62, 120, ${rp.alpha * 1.15})`;
        ctx.lineWidth = rp.isLime ? 1.8 : 2.2;
        ctx.shadowColor = rp.isLime ? '#B8F200' : '#093E78';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Update & draw Glowing Comet Trail
      for (let i = cometTrail.length - 1; i >= 0; i--) {
        const pt = cometTrail[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life += 1;
        const progress = 1 - pt.life / pt.maxLife;
        if (progress <= 0) {
          cometTrail.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = progress * 0.9;
        ctx.fillStyle = pt.isLime ? '#B8F200' : '#093E78';
        ctx.shadowColor = pt.isLime ? '#B8F200' : '#093E78';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * progress, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Active pointer magnetic core orb
      if (pointer.active) {
        ctx.save();
        ctx.fillStyle = 'rgba(184, 242, 0, 0.95)';
        ctx.shadowColor = '#B8F200';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 3.6, 0, Math.PI * 2);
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
      window.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return (
    <div className="min-h-dvh bg-[#0B0B0C] text-white flex flex-col items-center justify-center px-5 py-10 relative overflow-hidden select-none">
      {/* Interactive Cyber Energy Wave & Magnetic Ripple Grid Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
      />

      <div className="w-full max-w-md flex flex-col items-center text-center relative z-10">
        {/* Seamless Blended Custom /fuelhub-logo.png on Midnight Black (#0B0B0C) */}
        <div className="relative flex items-center justify-center mb-5">
          <div
            aria-hidden="true"
            className="absolute inset-4 rounded-full bg-gradient-to-tr from-[#093E78]/45 via-[#B8F200]/20 to-transparent blur-2xl"
          />
          <img
            src="/fuelhub-logo.png"
            alt="Fuel Hub Logo"
            className="relative w-64 h-64 sm:w-72 sm:h-72 object-contain mix-blend-lighten [mask-image:radial-gradient(closest-side,black_76%,transparent_100%)]"
          />
        </div>

        {/* Sleek Royal Blue (#093E78) Button accented with Electric Lime Green (#B8F200) */}
        <button
          type="button"
          onClick={startShift}
          className="mt-3 w-full max-w-xs py-4 px-6 rounded-2xl bg-gradient-to-r from-[#093E78] via-[#0B4D94] to-[#093E78] hover:brightness-110 active:scale-[0.985] text-white font-black text-lg tracking-wide border-2 border-[#B8F200]/80 shadow-[0_0_28px_rgba(184,242,0,0.32),0_0_20px_rgba(9,62,120,0.65)] transition-all flex items-center justify-center gap-3 cursor-pointer"
        >
          <span>Start Shift</span>
          <span className="w-7 h-7 rounded-full bg-[#B8F200] text-[#0B0B0C] flex items-center justify-center shadow-[0_0_12px_rgba(184,242,0,0.75)]">
            <ArrowRight className="w-4 h-4 stroke-[2.8]" />
          </span>
        </button>
      </div>
    </div>
  );
};
