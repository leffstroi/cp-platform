'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Camera, Award, Flame, Calendar, Edit3, Check } from 'lucide-react';

export default function UserProfile({ profile, solvedList, lang, t, onProfileUpdated, onOpenProblem }: any) {
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(profile?.username || '');
  const [country, setCountry] = useState(profile?.country || 'KG');
  const [institution, setInstitution] = useState(profile?.institution || '');
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [hoveredDay, setHoveredDay] = useState<any | null>(null);

  // Группируем решенные задачи по датам (YYYY-MM-DD)
  const solvedByDate: Record<string, any[]> = {};
  (solvedList || []).forEach((item: any) => {
    const d = item.solved_date || new Date().toISOString().split('T')[0];
    if (!solvedByDate[d]) solvedByDate[d] = [];
    solvedByDate[d].push(item);
  });

  // Генерируем 365 дней выбранного года
  const startOfYear = new Date(selectedYear, 0, 1);
  const days = Array.from({ length: 365 }, (_, i) => {
    const dt = new Date(startOfYear);
    dt.setDate(startOfYear.getDate() + i);
    const iso = dt.toISOString().split('T')[0];
    const items = solvedByDate[iso] || [];
    const maxDiff = items.length > 0 ? Math.max(...items.map((x: any) => x.difficulty || 800)) : 0;
    return { iso, items, maxDiff };
  });

  // Цвет ячейки по максимальному рейтингу задачи за день (как в Codeforces Rating-Based Heatmap)
  const getRatingColor = (diff: number) => {
    if (diff === 0) return 'bg-slate-800/70';
    if (diff < 1200) return 'bg-slate-400';      // Newbie (серый)
    if (diff < 1400) return 'bg-emerald-500';    // Pupil (зеленый)
    if (diff < 1600) return 'bg-cyan-400';       // Specialist (бирюзовый)
    if (diff < 1900) return 'bg-blue-500';       // Expert (синий)
    if (diff < 2100) return 'bg-purple-500';     // CM (фиолетовый)
    if (diff < 2400) return 'bg-amber-500';      // Master (оранжевый)
    return 'bg-red-500';                            // Grandmaster (красный)
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !profile) return;
    const file = e.target.files[0];
    const fileExt = file.name.split('.').pop();
    const fileName = profile.id + '-' + Date.now() + '.' + fileExt;

    setUploading(true);
    const { error } = await supabase.storage.from('avatars').upload(fileName, file);
    if (!error) {
      const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
      await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', profile.id);
      onProfileUpdated({ ...profile, avatar_url: data.publicUrl });
    }
    setUploading(false);
  };

  const handleSaveProfile = async () => {
    if (!profile) return;
    const { error } = await supabase
      .from('profiles')
      .update({ username, country, institution })
      .eq('id', profile.id);
    if (!error) {
      onProfileUpdated({ ...profile, username, country, institution });
      setEditing(false);
    } else {
      alert(error.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-6">
        <div className="relative group shrink-0">
          <img
            src={profile?.avatar_url || ""}
            alt="Avatar"
            className="w-28 h-28 rounded-2xl object-cover border-2 border-cyan-500/50 bg-slate-800"
          />
          {profile && (
            <label className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center cursor-pointer transition text-xs text-white gap-1">
              <Camera className="w-6 h-6" />
              <span>{uploading ? '...' : (lang === 'ru' ? 'Фото' : 'Photo')}</span>
              <input type="file" accept="image/*" onChange={handleAvatarUpload} disabled={uploading} className="hidden" />
            </label>
          )}
        </div>

        <div className="flex-1 w-full">
          {editing ? (
            <div className="space-y-3 max-w-md">
              <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Никнейм" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white" />
              <div className="flex gap-2">
                <select value={country} onChange={(e) => setCountry(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white">
                  <option value="KG">🇰🇬 KG</option>
                  <option value="KZ">🇰🇿 KZ</option>
                  <option value="RU">🇷🇺 RU</option>
                  <option value="UZ">🇺🇿 UZ</option>
                </select>
                <input value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="Лицей / Школа / ВУЗ" className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white" />
              </div>
              <button onClick={handleSaveProfile} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 text-xs font-bold text-white">
                <Check className="w-4 h-4" /> {lang === 'ru' ? 'Сохранить' : 'Save'}
              </button>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-white">{profile?.username || 'Guest'}</h2>
                  <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    {profile?.role || 'user'}
                  </span>
                </div>
                {profile && (
                  <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700">
                    <Edit3 className="w-3.5 h-3.5" /> {lang === 'ru' ? 'Изменить профиль' : 'Edit Profile'}
                  </button>
                )}
              </div>
              <p className="text-sm text-slate-400 mt-1">
                {profile?.country || 'KG'} {profile?.institution ? '• ' + profile.institution : ''}
              </p>
              <div className="flex flex-wrap gap-4 mt-4">
                <div className="bg-slate-950 px-4 py-2 rounded-xl border border-slate-800 flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span className="text-xs text-slate-400">{lang === 'ru' ? 'Рейтинг:' : 'Rating:'}</span>
                  <span className="font-bold text-amber-400">
                    {profile?.rating ? profile.rating : (lang === 'ru' ? 'Unrated (0)' : 'Unrated (0)')}
                  </span>
                </div>
                <div className="bg-slate-950 px-4 py-2 rounded-xl border border-slate-800 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs text-slate-400">{lang === 'ru' ? 'Решено:' : 'Solved:'}</span>
                  <span className="font-bold text-emerald-400">{(solvedList || []).length}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h3 className="font-bold text-slate-200 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-cyan-400" /> Codeforces Rating-Based Heatmap
            </h3>
            <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white">
              <option value={2026}>2026</option>
              <option value={2027}>2027</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span>800</span>
            <span className="w-3 h-3 rounded-sm bg-slate-400" />
            <span className="w-3 h-3 rounded-sm bg-emerald-500" />
            <span className="w-3 h-3 rounded-sm bg-cyan-400" />
            <span className="w-3 h-3 rounded-sm bg-blue-500" />
            <span className="w-3 h-3 rounded-sm bg-purple-500" />
            <span className="w-3 h-3 rounded-sm bg-amber-500" />
            <span className="w-3 h-3 rounded-sm bg-red-500" />
            <span>2400+</span>
</div>
</div>
<div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto pb-2">
{days.map((d) => (
<div
key={d.iso}
onMouseEnter={() => setHoveredDay(d)}
className={'w-3.5 h-3.5 rounded-sm cursor-pointer transition hover:ring-2 hover:ring-white ' + getRatingColor(d.maxDiff)}
/>
))}
</div>
<div className="p-3 rounded-xl bg-slate-950 border border-slate-800 min-h-[54px] flex items-center justify-between text-xs">
{hoveredDay ? (
hoveredDay.items.length > 0 ? (
<div className="space-y-1">
<div className="text-slate-400 font-mono">{hoveredDay.iso} • Max Rating: <b className="text-amber-400">{hoveredDay.maxDiff}</b></div>
<div className="flex flex-wrap gap-2">
{hoveredDay.items.map((p: any, idx: number) => (
<button
key={idx}
onClick={() => onOpenProblem && onOpenProblem(p.problem_id)}
className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300 hover:border-cyan-400"
>
[{p.difficulty}] {p.problem_title}
</button>
))}
</div>
</div>
) : (
<span className="text-slate-500">{hoveredDay.iso}: {lang === 'ru' ? 'Нет решенных задач' : 'No problems solved'}</span>
)
) : (
<span className="text-slate-500">
{lang === 'ru' ? 'Наведите курсор на любой день в календаре, чтобы увидеть решенные задачи и их сложность' : 'Hover over any day in the heatmap to inspect solved problems and ratings'}
</span>
)}
</div>
</div>
</div>
);
}
