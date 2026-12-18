'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { COUNTRIES } from '@/lib/data';
import { Camera, Calendar, Edit3, Check, TrendingUp, Clock, Eye, Activity } from 'lucide-react';

export default function UserProfile({ profile, solvedList, ratingHistory, userSubmissions, session, isModOrAdmin, lang, onProfileUpdated, onOpenProblem }: any) {
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(profile?.username || '');
  const [country, setCountry] = useState(profile?.country || 'KG');
  const [institution, setInstitution] = useState(profile?.institution || '');
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [hoveredDay, setHoveredDay] = useState<any | null>(null);
  const [viewSub, setViewSub] = useState<any | null>(null);

  const solvedItems = solvedList || [];
  const history = ratingHistory || [];
  const subs = userSubmissions || [];
  const contestsCount = history.length;
  const avgPerContest = contestsCount > 0 ? (solvedItems.length / contestsCount).toFixed(1) : '0.0';

  const solvedByDate: Record<string, any[]> = {};
  solvedItems.forEach((item: any) => {
    const d = item.solved_date || new Date().toISOString().split('T')[0];
    if (!solvedByDate[d]) solvedByDate[d] = [];
    solvedByDate[d].push(item);
  });

  const startOfYear = new Date(selectedYear, 0, 1);
  const days = Array.from({ length: 365 }, (_, i) => {
    const dt = new Date(startOfYear);
    dt.setDate(startOfYear.getDate() + i);
    const iso = dt.toISOString().split('T')[0];
    const items = solvedByDate[iso] || [];
    const maxDiff = items.length > 0 ? Math.max(...items.map((x: any) => x.difficulty || 800)) : 0;
    return { iso, items, maxDiff };
  });

  const getRatingColor = (diff: number) => {
    if (diff === 0) return 'bg-slate-800/70';
    if (diff < 1200) return 'bg-slate-400';
    if (diff < 1400) return 'bg-emerald-500';
    if (diff < 1600) return 'bg-cyan-400';
    if (diff < 1900) return 'bg-blue-500';
    if (diff < 2100) return 'bg-purple-500';
    if (diff < 2400) return 'bg-amber-500';
    return 'bg-red-500';
  };

  const points = history.length > 0
    ? history.map((h: any, i: number) => {
        const x = history.length === 1 ? 300 : 40 + (i * 520) / (history.length - 1);
        const y = 170 - Math.min(150, Math.max(10, ((h.new_rating - 800) / 1800) * 140));
        return { x, y, rating: h.new_rating };
      })
    : [];
  const polylineStr = points.map((p: any) => p.x + ',' + p.y).join(' ');

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !profile) return;
    const file = e.target.files[0];
    const fileName = profile.id + '-' + Date.now() + '.' + file.name.split('.').pop();
    setUploading(true);
    const { error } = await supabase.storage.from('avatars').upload(fileName, file);
    if (!error) {
      const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
      await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', profile.id);
      onProfileUpdated && onProfileUpdated({ ...profile, avatar_url: data.publicUrl });
    }
    setUploading(false);
  };

  const handleSaveProfile = async () => {
    if (!profile) return;
    const { error } = await supabase.from('profiles').update({ username, country, institution }).eq('id', profile.id);
    if (!error) {
      onProfileUpdated && onProfileUpdated({ ...profile, username, country, institution });
      setEditing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-6">
        <div className="relative group shrink-0">
          <img src={profile?.avatar_url || ""} alt="Avatar" className="w-28 h-28 rounded-2xl object-cover border-2 border-cyan-500/50 bg-slate-800" />
          {onProfileUpdated && profile && (
            <label className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center cursor-pointer transition text-xs text-white gap-1">
              <Camera className="w-6 h-6" />
              <span>{uploading ? '...' : 'Фото'}</span>
              <input type="file" accept="image/*" onChange={handleAvatarUpload} disabled={uploading} className="hidden" />
            </label>
          )}
        </div>

        <div className="flex-1 w-full">
          {editing ? (
            <div className="space-y-3 max-w-md">
              <input value={username} onChange={(e) => setUsername(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
              <div className="flex gap-2">
                <select value={country} onChange={(e) => setCountry(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white">
                  {Object.entries(COUNTRIES).map(([code, label]) => (
                    <option key={code} value={code}>{label}</option>
                  ))}
                </select>
                <input value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="Учебное заведение" className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
              </div>
              <button onClick={handleSaveProfile} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-xs font-bold text-white">
                <Check className="w-4 h-4" /> Сохранить
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-white">{profile?.username || 'Guest'}</h2>
                  <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">{profile?.role || 'user'}</span>
                </div>
                {onProfileUpdated && profile && (
                  <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700">
                    <Edit3 className="w-3.5 h-3.5" /> Изменить профиль
                  </button>
                )}
              </div>
              <div className="text-sm text-slate-300 space-y-1">
                <div>{COUNTRIES[profile?.country || 'KG'] || '🇰🇬 Кыргызстан'}</div>
                {profile?.institution && <div className="text-slate-400">Учебное заведение: <b className="text-slate-200">{profile.institution}</b></div>}
                {profile?.created_at && (
                  <div className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> На платформе с: {new Date(profile.created_at).toLocaleDateString()}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <div className="text-xs text-slate-400">Рейтинг</div>
                  <div className="font-bold text-amber-400 text-base mt-0.5">{profile?.rating ? profile.rating : 'Unrated (0)'}</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <div className="text-xs text-slate-400">Всего решено</div>
                  <div className="font-bold text-emerald-400 text-base mt-0.5">{solvedItems.length}</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <div className="text-xs text-slate-400">Контестов</div>
                  <div className="font-bold text-cyan-400 text-base mt-0.5">{contestsCount}</div>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <div className="text-xs text-slate-400">В среднем за раунд</div>
                  <div className="font-bold text-purple-400 text-base mt-0.5">{avgPerContest}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-6 space-y-3">
        <h3 className="font-bold text-slate-200 flex items-center gap-2 text-base">
          <TrendingUp className="w-5 h-5 text-amber-400" /> График изменения рейтинга
        </h3>
        {points.length === 0 ? (
          <div className="h-28 flex items-center justify-center text-sm text-slate-500 bg-slate-950/60 rounded-xl border border-slate-800">
            Участвуйте в рейтинговых контестах, чтобы построить график рейтинга!
          </div>
        ) : (
<svg viewBox="0 0 600 190" className="w-full h-44 bg-slate-950 rounded-xl border border-slate-800 p-2">
{points.length > 1 && <polyline fill="none" stroke="#f59e0b" strokeWidth="3" points={polylineStr} />}
{points.map((pt: any, i: number) => (
<g key={i}>
<circle cx={pt.x} cy={pt.y} r="5" fill="#fbbf24" />
<text x={pt.x} y={pt.y - 10} fill="#fcd34d" fontSize="11" textAnchor="middle" fontWeight="bold">{pt.rating}</text>
</g>
))}
</svg>
)}
</div>
<div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-6 space-y-4">
<div className="flex flex-wrap items-center justify-between gap-3">
<div className="flex items-center gap-3">
<h3 className="font-bold text-slate-200 flex items-center gap-2 text-base">
<Calendar className="w-5 h-5 text-cyan-400" /> Codeforces Rating-Based Heatmap
</h3>
<select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white">
<option value={2026}>2026</option>
<option value={2027}>2027</option>
</select>
</div>
<div className="flex items-center gap-1.5 text-xs text-slate-400">
<span>800</span>
<span className="w-3.5 h-3.5 rounded-sm bg-slate-400" />
<span className="w-3.5 h-3.5 rounded-sm bg-emerald-500" />
<span className="w-3.5 h-3.5 rounded-sm bg-cyan-400" />
<span className="w-3.5 h-3.5 rounded-sm bg-blue-500" />
<span className="w-3.5 h-3.5 rounded-sm bg-purple-500" />
<span className="w-3.5 h-3.5 rounded-sm bg-amber-500" />
<span className="w-3.5 h-3.5 rounded-sm bg-red-500" />
<span>2400+</span>
</div>
</div>
<div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto pb-2">
{days.map((d) => (
<div key={d.iso} onMouseEnter={() => setHoveredDay(d)} className={'w-3.5 h-3.5 rounded-sm cursor-pointer transition hover:ring-2 hover:ring-white ' + getRatingColor(d.maxDiff)} />
))}
</div>
<div className="p-3 rounded-xl bg-slate-950 border border-slate-800 min-h-[52px] flex items-center text-xs">
{hoveredDay ? (
hoveredDay.items.length > 0 ? (
<div className="flex flex-wrap items-center gap-2">
<span className="text-slate-400 font-mono">{hoveredDay.iso}:</span>
{hoveredDay.items.map((p: any, idx: number) => (
<button key={idx} onClick={() => onOpenProblem && onOpenProblem(p.problem_id)} className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-cyan-300 hover:border-cyan-400">
[{p.difficulty}] {p.problem_title}
</button>
))}
</div>
) : (
<span className="text-slate-500">{hoveredDay.iso}: Нет решенных задач</span>
)
) : (
<span className="text-slate-500">Наведите на день в календаре, чтобы увидеть решенные задачи</span>
)}
</div>
</div>
{/* Статус посылок пользователя внутри профиля */}
<div className="bg-slate-900/95 border border-slate-800 rounded-2xl divide-y divide-slate-800/60">
<div className="p-5 font-bold text-white flex items-center gap-2 text-base">
<Activity className="w-5 h-5 text-cyan-400" /> История посылок ({subs.length})
</div>
{subs.length === 0 ? (
<div className="p-6 text-center text-sm text-slate-500">Отправленных решений пока нет</div>
) : (
subs.map((s: any) => {
const canSeeCode = s.user_id === session?.user?.id || isModOrAdmin;
return (
<div key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
<div className="flex items-center gap-3">
<span className="text-slate-500 font-mono text-xs">#{s.id}</span>
<button onClick={() => onOpenProblem && onOpenProblem(s.problem_id)} className="font-semibold text-cyan-300 hover:underline">
{s.problem_title}
</button>
<span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-xs text-slate-400">{s.language}</span>
</div>
<div className="flex items-center gap-4">
<span className="text-xs text-slate-400">{s.execution_time_ms || 15} ms</span>
<span className={'font-bold text-xs ' + (s.verdict === 'AC' ? 'text-emerald-400' : 'text-red-400')}>{s.verdict}</span>
{canSeeCode ? (
<button onClick={() => setViewSub(s)} className="flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-cyan-300">
<Eye className="w-3.5 h-3.5" /> Код
</button>
) : (
<span className="text-xs text-slate-600">Скрыто</span>
)}
</div>
</div>
);
})
)}
</div>
{viewSub && (
<div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
<div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 space-y-3">
<div className="flex justify-between items-center">
<span className="font-bold text-white text-sm">{viewSub.problem_title} • {viewSub.language} • {viewSub.verdict}</span>
<button onClick={() => setViewSub(null)} className="text-slate-400 hover:text-white">✕</button>
</div>
<pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-slate-200 max-h-96 overflow-auto border border-slate-800">
{viewSub.source_code}
</pre>
</div>
</div>
)}
</div>
);
}
