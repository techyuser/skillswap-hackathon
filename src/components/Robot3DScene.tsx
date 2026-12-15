import React, { useEffect, useRef } from 'react';

export const Robot3DScene: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number;
    let theta = 0;
    let mx = 0;
    let my = 0;

    const handleMouse = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mx = ((e.clientX - rect.left) / canvas.width) * 2 - 1;
      my = -(((e.clientY - rect.top) / canvas.height) * 2 - 1);
    };

    window.addEventListener('mousemove', handleMouse);

    // simple 3D project
    const project = (x: number, y: number, z: number, cx: number, cy: number, scale: number, rotY: number, rotX: number) => {
      // rotate Y
      const x1 = x * Math.cos(rotY) + z * Math.sin(rotY);
      const z1 = -x * Math.sin(rotY) + z * Math.cos(rotY);
      // rotate X
      const y1 = y * Math.cos(rotX) - z1 * Math.sin(rotX);
      const z2 = y * Math.sin(rotX) + z1 * Math.cos(rotX);
      const persp = 300 / (300 + z2 + 300);
      return {
        sx: cx + x1 * scale * persp,
        sy: cy + y1 * scale * persp,
        depth: z2,
      };
    };

    // draw a 3D box centered at origin
    const drawBox = (cx: number, cy: number, scale: number, w: number, h: number, d: number, rotY: number, rotX: number, color: string, stroke: string) => {
      const hw = w / 2, hh = h / 2, hd = d / 2;
      const corners = [
        [-hw, -hh, -hd], [hw, -hh, -hd], [hw, hh, -hd], [-hw, hh, -hd],
        [-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd],
      ].map(([x, y, z]) => project(x, y, z, cx, cy, scale, rotY, rotX));

      const faces = [
        [4, 5, 6, 7], // front
        [1, 2, 6, 5], // right
        [0, 1, 5, 4], // top
        [3, 2, 1, 0], // back
        [7, 6, 2, 3], // bottom
        [0, 3, 7, 4], // left
      ];

      // sort by depth (avg)
      const sorted = faces
        .map(f => ({ f, depth: f.reduce((s, i) => s + corners[i].depth, 0) / 4 }))
        .sort((a, b) => b.depth - a.depth);

      sorted.forEach(({ f }) => {
        ctx.beginPath();
        f.forEach((ci, idx) => {
          if (idx === 0) ctx.moveTo(corners[ci].sx, corners[ci].sy);
          else ctx.lineTo(corners[ci].sx, corners[ci].sy);
        });
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
      return corners;
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      theta += 0.015;
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      const rotY = theta + mx * 0.8;
      const rotX = -my * 0.5 + 0.3;

      // Floating orbit particles
      ctx.fillStyle = '#6366f1';
      for (let i = 0; i < 30; i++) {
        const a = theta * 0.5 + i * 0.5;
        const px = cx + Math.cos(a) * (90 + i * 2);
        const py = cy + Math.sin(a * 2) * 30 - 30;
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.globalAlpha = 0.4;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Shadow ellipse
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 85, 70, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Body box
      drawBox(cx, cy + 25, 1, 85, 75, 55, rotY, rotX, '#1e293b', '#3b82f6');
      // Head box
      const headY = cy - 55 + Math.sin(theta * 2) * 4 + my * 15;
      const headX = cx + mx * 10;
      drawBox(headX, headY, 1, 95, 70, 60, rotY + mx * 0.3, rotX + my * 0.2, '#0f172a', '#6366f1');

      // Eyes (front face approximate)
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(headX - 18, headY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(headX + 18, headY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Antenna
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(headX, headY - 35);
      ctx.lineTo(headX, headY - 55);
      ctx.stroke();
      ctx.fillStyle = '#22d3ee';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(headX, headY - 60, 5 + Math.sin(theta * 4) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      rafId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('mousemove', handleMouse);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return <canvas ref={canvasRef} width={360} height={300} className="mx-auto" aria-label="Interactive 3D robot" />;
};
