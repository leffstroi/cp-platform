'use client';

import React, { useState } from 'react';
import { Sparkles, Search, PlusCircle } from 'lucide-react';

export function NewsView({ news, lang }: any) {
  return (
    <div className="space-y-4">
      <div className="p-6 rounded-2xl bg-gradient-to-r from-cyan-950/80 via-slate-900 to-emerald-950/80 border border-cyan-500/30">
        <div className="flex items-center gap-2 text-emerald-300 text-sm font-bold mb-1">
          <Sparkles className="w-4 h-4" /> TrackCP Winter Season 2027
        </div>
        <h1 className="text-2xl font-extrabold text-white">
          {lang === 'ru' ? 'Тренируйся к олимпиадам в новом формате!' : 'Train for Olympiads with Next-Gen Styles!'}
        </h1>
        <p className="text-sm text-slate-300 mt-2">
          {lang === 'ru'
            ? 'Классические задачи, поиск багов (Debug), ускорение решений (TLE -> AC) и встроенный Heatmap.'
            : 'Classic tasks, Bug Hunting, Code Optimization (TLE -> AC), and built-in Heatmap.'}
        </p>
      </div>

      {news.length === 0 ? (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-white">
            {lang === 'ru' ? '🎄 Добро пожаловать на TrackCP!' : '🎄 Welcome to TrackCP!'}
          </h2>
          <p className="text-sm text-slate-400 mt-2">
            {lang === 'ru'
              ? 'Перейдите во вкладку «Задачи», чтобы открыть встроенную IDE и решить первую задачу!'
              : 'Go to Problems tab to open the built-in IDE and solve your first task!'}
          </p>
        </div>
      ) : (
        news.map((item: any) => (
          <div key={item.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white">{lang === 'ru' ? item.title_ru : item.title_en}</h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">{lang === 'ru' ? item.content_ru : item.content_en}</p>
            <div className="text-xs text-slate-500 mt-4">By {item.author_name}</div>
          </div>
        ))
      )}
    </div>
  );
}

export function ProblemsView({ problems, solvedIds, lang, t, onSelect }: any) {
  const [diffFilter, setDiffFilter] = useState('ALL');
  const [styleFilter, setStyleFilter] = useState('ALL');
  const [tagFilter, setTagFilter] = useState('ALL');

  const filtered = problems.filter((p: any) => {
    if (styleFilter !== 'ALL' && p.style !== styleFilter) return false;
    if (tagFilter !== 'ALL' && !p.tags?.includes(tagFilter)) return false;
    if (diffFilter === 'EASY' && p.difficulty > 1000) return false;
    if (diffFilter === 'MEDIUM' && (p.difficulty <= 1000 || p.difficulty > 1400)) return false;
    if (diffFilter === 'HARD' && p.difficulty <= 1400) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-wrap gap-3">
        <select value={diffFilter} onChange={(e) => setDiffFilter(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200">
          <option value="ALL">{t.allDifficulties}</option>
          <option value="EASY">800 - 1000 (Easy)</option>
          <option value="MEDIUM">1100 - 1400 (Medium)</option>
          <option value="HARD">1500+ (Hard)</option>
        </select>

        <select value={styleFilter} onChange={(e) => setStyleFilter(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200">
          <option value="ALL">{t.allStyles}</option>
          <option value="classic">Classic (ICPC/IOI)</option>
          <option value="debug">Debug</option>
          <option value="optimize">Optimize</option>
          <option value="constructive">Constructive</option>
        </select>

        <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200">
          <option value="ALL">{t.allTags}</option>
          <option value="math">math</option>
          <option value="binary search">binary search</option>
          <option value="prefix sums">prefix sums</option>
          <option value="graphs">graphs</option>
          <option value="greedy">greedy</option>
        </select>
      </div>

      <div className="space-y-2">
        {filtered.map((p: any) => {
          const isSolved = solvedIds.includes(p.id);
          return (
            <div
              key={p.id}
              onClick={() => onSelect(p)}
              className={'p-4 rounded-xl border border-slate-800 flex items-center justify-between gap-4 cursor-pointer transition hover:border-cyan-500/50 ' + (isSolved ? 'bg-emerald-950/20' : 'bg-slate-900/90')}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-500">#{p.id}</span>
                  <span className="font-bold text-cyan-300">{p.title}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-amber-300 border border-slate-700">{p.style}</span>
                  {p.tags?.map((tag: string) => (
                    <span key={tag} className="text-[11px] px-2 py-0.5 rounded bg-slate-950 text-slate-400">{tag}</span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <span className="font-mono font-bold text-amber-400 text-sm">{p.difficulty}</span>
                <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600/20 text-cyan-300 border border-cyan-500/30">
                  {isSolved ? '✅ AC' : t.solveBtn}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function RatingView({ users, lang, t }: any) {
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  const filtered = users.filter((u: any) => {
    if (countryFilter !== 'ALL' && u.country !== countryFilter) return false;
    if (query && !u.username?.toLowerCase().includes(query.toLowerCase()) && !u.institution?.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchUser}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none"
          />
        </div>
        <select value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200">
          <option value="ALL">🌍 All Countries</option>
          <option value="KG">🇰🇬 Kyrgyzstan (KG)</option>
          <option value="KZ">🇰🇿 Kazakhstan (KZ)</option>
          <option value="RU">🇷🇺 Russia (RU)</option>
          <option value="UZ">🇺🇿 Uzbekistan (UZ)</option>
        </select>
      </div>

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl divide-y divide-slate-800/60">
        {filtered.map((u: any, i: number) => (
          <div key={u.id} className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-slate-500 w-6">#{i + 1}</span>
              <div>
                <div className="font-bold text-cyan-300 text-sm">{u.username}</div>
                <div className="text-xs text-slate-400">{u.country} {u.institution ? '• ' + u.institution : ''}</div>
              </div>
            </div>
            <div className="font-mono font-bold text-amber-400">{u.rating}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminView({ onCreate, lang, t }: any) {
  const [title, setTitle] = useState('');
  const [diff, setDiff] = useState(1000);
  const [style, setStyle] = useState('classic');
  const [tags, setTags] = useState('math, greedy');
  const [statement, setStatement] = useState('');
  const [sampleIn, setSampleIn] = useState('');
  const [sampleOut, setSampleOut] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
onCreate({ title, diff, style, tags, statement, sampleIn, sampleOut });
setTitle('');
setStatement('');
};
return (
<form onSubmit={handleSubmit} className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-6 space-y-4">
<h2 className="text-xl font-bold text-amber-300 flex items-center gap-2">
<PlusCircle className="w-5 h-5" /> {t.addProblemTitle}
</h2>
<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
<input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Название задачи" className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
<input type="number" value={diff} onChange={(e) => setDiff(Number(e.target.value))} placeholder="Сложность" className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
<select value={style} onChange={(e) => setStyle(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white">
<option value="classic">classic</option>
<option value="debug">debug</option>
<option value="optimize">optimize</option>
<option value="constructive">constructive</option>
</select>
</div>
<input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Теги через запятую" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
<textarea required rows={4} value={statement} onChange={(e) => setStatement(e.target.value)} placeholder="Условие задачи..." className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white" />
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
<textarea rows={2} value={sampleIn} onChange={(e) => setSampleIn(e.target.value)} placeholder="Пример ввода" className="bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs font-mono text-white" />
<textarea rows={2} value={sampleOut} onChange={(e) => setSampleOut(e.target.value)} placeholder="Пример вывода" className="bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs font-mono text-white" />
</div>
<button type="submit" className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 font-bold text-sm text-white">
{lang === 'ru' ? 'Опубликовать задачу' : 'Publish Problem'}
</button>
</form>
);
}
