'use client';

import React from 'react';

export default function WinterBackdrop() {
  const flakes = Array.from({ length: 45 }, (_, i) => ({
    id: i,
    left: ((i * 23 + 5) % 98) + '%',
    size: (i % 4) + 3 + 'px',
    duration: 8 + (i % 10) + 's',
    delay: -(i % 12) + 's',
    opacity: 0.25 + (i % 5) * 0.1,
  }));

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none">
      <style>{`
        @keyframes snowfall {
          0% { transform: translateY(-10vh) translateX(0px); }
          50% { transform: translateY(50vh) translateX(15px); }
          100% { transform: translateY(110vh) translateX(-10px); }
        }
      `}</style>
      {flakes.map((f) => (
        <div
          key={f.id}
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animation: `snowfall ${f.duration} linear ${f.delay} infinite`,
          }}
          className="absolute top-0 rounded-full bg-white blur-[0.5px]"
        />
      ))}
    </div>
  );
}
