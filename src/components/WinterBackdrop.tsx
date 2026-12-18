'use client';

import React from 'react';

export default function WinterBackdrop() {
  const flakes = Array.from({ length: 36 }, (_, i) => ({
    id: i,
    left: ((i * 29 + 7) % 98) + '%',
    top: ((i * 43 + 11) % 92) + '%',
    size: i % 3 === 0 ? 18 : i % 2 === 0 ? 13 : 9,
    opacity: i % 2 === 0 ? 0.35 : 0.2,
  }));

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none">
      {/* Мягкое северное сияние */}
      <div className="absolute -top-32 left-1/4 w-[600px] h-[300px] bg-cyan-500/10 blur-[120px] rounded-full" />
      <div className="absolute top-20 right-1/4 w-[500px] h-[250px] bg-emerald-500/10 blur-[120px] rounded-full" />

      {/* Снежинки по всему экрану */}
      {flakes.map((f) => (
        <div
          key={f.id}
          style={{ left: f.left, top: f.top, fontSize: f.size, opacity: f.opacity }}
          className="absolute text-cyan-100 animate-pulse"
        >
          ❄
        </div>
      ))}

      {/* Упряжка Деда Мороза с оленями в верхнем небе */}
      <div className="absolute top-20 right-12 opacity-25 flex items-center gap-2 text-2xl animate-bounce">
        <span>🛷🎅</span>
        <span className="text-xs text-amber-300">✨</span>
        <span>🦌🦌🦌</span>
      </div>

      {/* Новогодний городок снизу (домики, ёлки, снеговики, коньки) */}
      <div className="absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-cyan-950/40 to-transparent flex items-end justify-between px-8 pb-2 opacity-30 text-2xl">
        <div className="flex items-end gap-4">
          <span>🌲🏠🌲</span>
          <span>⛄⛸️</span>
          <span className="hidden md:inline">🏡🎄🏠</span>
        </div>
        <div className="flex items-end gap-4">
          <span className="hidden md:inline">🎄🏡🎄</span>
          <span>⛷️❄️</span>
          <span>🏠🎄🌲</span>
        </div>
      </div>
    </div>
  );
}
