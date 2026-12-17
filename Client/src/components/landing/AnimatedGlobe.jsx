import React, { useEffect, useRef } from "react";
import { useTheme } from "@/context/Themecontext";

// Generate evenly distributed points on a unit sphere (Fibonacci lattice)
function createSpherePoints(count) {
  const points = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = goldenAngle * i;
    points.push({
      x: Math.cos(theta) * radius,
      y,
      z: Math.sin(theta) * radius,
      pulseOffset: i * 0.4,
    });
  }
  return points;
}

export default function AnimatedGlobe({ className = "" }) {
  const canvasRef = useRef(null);
  const { theme } = useTheme();
  const isDark = theme === "dark";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let animationId;
    let angle = 0;
    const points = createSpherePoints(96);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const draw = (time) => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) * 0.42;

      ctx.clearRect(0, 0, w, h);

      // Subtle atmospheric glow
      const glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.15);
      if (isDark) {
        glow.addColorStop(0, "rgba(255, 255, 255, 0.06)");
        glow.addColorStop(0.6, "rgba(161, 161, 170, 0.025)");
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else {
        glow.addColorStop(0, "rgba(17, 17, 17, 0.045)");
        glow.addColorStop(0.6, "rgba(82, 82, 91, 0.02)");
        glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      }
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Outer sphere rim
      ctx.strokeStyle = isDark
        ? "rgba(255, 255, 255, 0.1)"
        : "rgba(17, 17, 17, 0.09)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      // Latitude rings
      const latitudes = [-0.6, -0.3, 0, 0.3, 0.6];
      latitudes.forEach((lat) => {
        const y = cy + lat * r;
        const rx = Math.sqrt(1 - lat * lat) * r;
        ctx.strokeStyle = isDark
          ? "rgba(255, 255, 255, 0.05)"
          : "rgba(17, 17, 17, 0.05)";
        ctx.beginPath();
        ctx.ellipse(cx, y, rx, rx * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Rotating longitude meridians
      const meridians = 6;
      for (let m = 0; m < meridians; m++) {
        const phi = angle + (m * Math.PI) / meridians;
        const rx = Math.abs(Math.cos(phi)) * r;
        ctx.strokeStyle = isDark
          ? "rgba(255, 255, 255, 0.055)"
          : "rgba(17, 17, 17, 0.055)";
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, r, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Project 3D points
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const tilt = 0.25;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);

      const projected = points.map((p) => {
        const x1 = p.x * cosA - p.z * sinA;
        const z1 = p.x * sinA + p.z * cosA;
        const y2 = p.y * cosT - z1 * sinT;
        const z2 = p.y * sinT + z1 * cosT;
        return {
          sx: cx + x1 * r,
          sy: cy + y2 * r,
          z: z2,
          pulseOffset: p.pulseOffset,
        };
      });

      // Subtle network connections on front hemisphere
      ctx.lineWidth = 0.7;
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        if (a.z < -0.1) continue;
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          if (b.z < -0.1) continue;
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const dist = Math.hypot(dx, dy);
          if (dist < r * 0.42) {
            const alpha = (1 - dist / (r * 0.42)) * 0.16;
            ctx.strokeStyle = isDark
              ? `rgba(245, 245, 245, ${alpha})`
              : `rgba(17, 17, 17, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      // Surface nodes
      projected.forEach((p) => {
        const depth = (p.z + 1) / 2; // 0..1
        const pulse = prefersReduced
          ? 0.5
          : (Math.sin(time * 0.002 + p.pulseOffset) + 1) / 2;
        const alpha = 0.12 + depth * 0.45 + pulse * 0.12;
        const radius = 1.1 + depth * 1.3;

        ctx.fillStyle = isDark
          ? `rgba(245, 245, 245, ${alpha})`
          : `rgba(17, 17, 17, ${alpha * 0.85})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, radius, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!prefersReduced) {
        angle += 0.0022;
        animationId = requestAnimationFrame(draw);
      }
    };

    animationId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
    };
  }, [isDark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}

