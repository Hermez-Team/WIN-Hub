import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const COLORS = ['#F49A38', '#EC6856', '#202648', '#16A34A', '#FEEDDA'];

export const CelebrationBurst: React.FC = () => {
  const reducedMotion = useReducedMotion();

  const pieces = useMemo(
    () =>
      Array.from({ length: 18 }).map((_, i) => {
        const angle = (i / 18) * Math.PI * 2;
        const dist = 54 + (i % 3) * 26;
        return {
          id: i,
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist - 14,
          rotate: (i % 2 === 0 ? 1 : -1) * (120 + (i % 4) * 45),
          color: COLORS[i % COLORS.length],
          size: i % 3 === 0 ? 9 : 6,
          delay: (i % 5) * 0.03,
        };
      }),
    [],
  );

  if (reducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
    >
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
          animate={{
            opacity: [1, 1, 0],
            x: p.x,
            y: p.y,
            scale: [0.5, 1.15, 0.7],
            rotate: p.rotate,
          }}
          transition={{ duration: 0.95, delay: p.delay, ease: [0.22, 1, 0.36, 1] }}
          style={{
            backgroundColor: p.color,
            width: p.size,
            height: p.size,
          }}
          className="absolute rounded-[2px]"
        />
      ))}
    </div>
  );
};
