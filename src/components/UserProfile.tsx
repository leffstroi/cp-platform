'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Camera, Award, Flame, Calendar } from 'lucide-react';

interface UserProfileProps {
  profile: any;
  solvedIds: number[];
  lang: 'ru' | 'en';
  t: any;
  onAvatarUpdated: (url: string) => void;
}

export default function UserProfile({ profile, solvedIds, lang, t, onAvatarUpdated }: UserProfileProps) {
  const [uploading, setUploading] = useState(false);

  // Генерируем 140 дней для красивой тепловой карты (Heatmap)
  const days = Array.from({ length: 140 }, (_, i) => {
    const count = i === 139 ? solvedIds.length : (i * 7 + 3) % 5 === 0 ? ((i % 3) + 1) : 0;
    return { day: i, count };
  });

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !profile) return;
    const file = e.target.files[0];
    const fileExt = file.name.split('.').pop();
    const fileName = `${profile.id}-${Date.now()}.${fileExt}`;

    setUploading(true);
    const { error: uploadError } = await supabase.storage.from('avatars').upload(fileName, file);

    if (!uploadError) {
      const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
      await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', profile.id);
      onAvatarUpdated(data.publicUrl);
    }
    setUploading(false);
  };

  return (
    <div className="space-y-6">
      {/* Карточка пользователя */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-6">
        <div className="relative group">
          <img
            src={profile?.avatar_url || `https://dicebear.com{profile?.username || 'cp'}`}
            alt="Avatar"
            className="w-24 h-24 rounded-2xl object-cover border-2 border-cyan-500/50 bg-slate-800"
          />
          {profile && (
            <label className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition">
              <Camera className="w-6 h-6 text-white" />
              <input type="file" accept="image/*" onChange={handleAvatarUpload} disabled={uploading} className="hidden" />
            </label>
          )}
        </div>

        <div className="text-center sm:text-left flex-1">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <h2 className="text-2xl font-bold text-white">{profile?.username || 'Гость (Demo)'}</h2>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              {profile?.role || 'user'}
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            {profile?.country || 'KG'} {profile?.institution ? `• ${profile.institution}` : '• TrackCP Participant'}
          </p>

          <div className="flex flex-wrap justify-center sm:justify-start gap-4 mt-4">
            <div className="bg-slate-950 px-4 py-2 rounded-xl border border-slate-800 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <span className="text-xs text-slate-400">{lang === 'ru' ? 'Рейтинг:' : 'Rating:'}</span>
              <span className="font-bold text-amber-400">{profile?.rating || 1200}</span>
            </div>
            <div className="bg-slate-950 px-4 py-2 rounded-xl border border-slate-800 flex items-center gap-2">
              <Flame className="w-4 h-4 text-emerald-400" />
              <span className="text-xs text-slate-400">{lang === 'ru' ? 'Решено:' : 'Solved:'}</span>
              <span className="font-bold text-emerald-400">{solvedIds.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Встроенный Heatmap активности (как в Codeforces) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-slate-200 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-400" /> {t.heatmapTitle}
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <span>{lang === 'ru' ? 'Меньше' : 'Less'}</span>
            <span className="w-3 h-3 rounded-sm bg-slate-800" />
            <span className="w-3 h-3 rounded-sm bg-emerald-900" />
            <span className="w-3 h-3 rounded-sm bg-emerald-600" />
            <span className="w-3 h-3 rounded-sm bg-emerald-400" />
            <span>{lang === 'ru' ? 'Больше' : 'More'}</span>
          </div>
        </div>

        <div className="grid grid-flow-col grid-rows-7 gap-1.5 overflow-x-auto pb-2">
          {days.map((d) => {
            const color =
              d.count === 0
                ? 'bg-slate-800/80'
                : d.count === 1
                ? 'bg-emerald-900'
                : d.count === 2
                ? 'bg-emerald-600'
                : 'bg-emerald-400';
            return (
              <div
                key={d.day}
                title={`${d.count} solved`}
                className={`w-3.5 h-3.5 rounded-sm ${color} transition hover:ring-2 hover:ring-white/50`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
