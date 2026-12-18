'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { COUNTRIES } from '@/lib/data';
import { Sparkles, Search, PlusCircle, Plus, UserPlus, Check, Calendar, Shield, Trash2 } from 'lucide-react';

export function NewsView({ news, lang }: any) {
  return (
    <div className="space-y-6">
      <div className="p-8 rounded-2xl bg-gradient-to-r from-cyan-950/90 via-slate-900 to-emerald-950/90 border border-cyan-500/30 shadow-xl">
        <div className="flex items-center gap-2 text-emerald-300 text-sm font-bold uppercase tracking-wider mb-2">
          <Sparkles className="w-5 h-5" /> TrackCP Winter Season 2027
        </div>
        <h1 className="text-3xl font-extrabold text-white">
          {lang === 'ru' ? 'Платформа спортивного программирования нового поколения' : 'Next-Gen Competitive Programming Platform'}
        </h1>
        <p className="text-base text-slate-300 mt-3 leading-relaxed max-w-3xl">
          {lang === 'ru'
            ? 'Участвуйте в рейтинговых раундах, решайте задачи в стилях Classic, Debug и Optimize, отслеживайте прогресс на Rating-Based Heatmap и делитесь разборами в блогах.'
            : 'Compete in rated rounds, solve Classic, Debug & Optimize problems, track your Rating-Based Heatmap, and publish editorials.'}
        </p>
      </div>

      {news.map((item: any) => (
        <article key={item.id} className="bg-slate-900/95 border border-slate-800 rounded-2xl p-8 space-y-3 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="px-2.5 py-1 rounded-md bg-cyan-950 text-cyan-300 font-bold">ОБЪЯВЛЕНИЕ</span>
            <span>{new Date(item.created_at).toLocaleDateString()} • {item.author_name}</span>
          </div>
          <h2 className="text-2xl font-bold text-white">{lang === 'ru' ? item.title_ru : item.title_en}</h2>
          <p className="text-base text-slate-300 leading-relaxed whitespace-pre-line">{lang === 'ru' ? item.content_ru : item.content_en}</p>
        </article>
      ))}
    </div>
  );
}

export function ProblemsView({ problems, solvedIds, lang, t, onSelect }: any) {
  const [diffFilter, setDiffFilter] = useState('ALL');
  const [styleFilter, setStyleFilter] = useState('ALL');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const allTags = Array.from(new Set(problems.flatMap((p: any) => p.tags || []))) as string[];

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const filtered = problems.filter((p: any) => {
    if (styleFilter !== 'ALL' && p.style !== styleFilter) return false;
    if (selectedTags.length > 0 && !selectedTags.every((t) => p.tags?.includes(t))) return false;
    if (diffFilter === 'EASY' && p.difficulty > 1000) return false;
    if (diffFilter === 'MEDIUM' && (p.difficulty <= 1000 || p.difficulty > 1400)) return false;
    if (diffFilter === 'HARD' && p.difficulty <= 1400) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap gap-3">
          <select value={diffFilter} onChange={(e) => setDiffFilter(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-200">
            <option value="ALL">{t.allDifficulties}</option>
            <option value="EASY">800 - 1000 (Easy)</option>
            <option value="MEDIUM">1100 - 1400 (Medium)</option>
            <option value="HARD">1500+ (Hard)</option>
          </select>
          <select value={styleFilter} onChange={(e) => setStyleFilter(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-200">
            <option value="ALL">{t.allStyles}</option>
            <option value="classic">Classic</option>
            <option value="debug">Debug</option>
            <option value="optimize">Optimize</option>
            <option value="constructive">Constructive</option>
          </select>
        </div>

        {/* Мультивыбор тегов */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-400 mr-1">Темы (можно выбрать несколько):</span>
          {allTags.map((tag) => {
            const active = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                onClick={() => toggleTag(tag)}
                className={'px-3 py-1 rounded-lg text-xs font-semibold border transition ' + (active ? 'bg-cyan-600 text-white border-cyan-400' : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-600')}
              >
                {active ? '✓ ' + tag : tag}
              </button>
            );
          })}
          {selectedTags.length > 0 && (
            <button onClick={() => setSelectedTags([])} className="text-xs text-red-400 hover:underline ml-2">Сбросить</button>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.map((p: any) => {
          const isSolved = solvedIds.includes(p.id);
          return (
            <div
              key={p.id}
              onClick={() => onSelect(p)}
              className={'p-5 rounded-2xl border border-slate-800 flex items-center justify-between gap-4 cursor-pointer transition hover:border-cyan-500/50 ' + (isSolved ? 'bg-emerald-950/25' : 'bg-slate-900/95')}
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs text-slate-500">#{p.id}</span>
                  <span className="font-bold text-cyan-300 text-base">{p.title}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="text-xs px-2.5 py-0.5 rounded bg-slate-800 text-amber-300 border border-slate-700">{p.style}</span>
                  {p.tags?.map((tag: string) => (
                    <span key={tag} className="text-xs px-2.5 py-0.5 rounded bg-slate-950 text-slate-400">{tag}</span>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <span className="font-mono font-bold text-amber-400 text-base">{p.difficulty}</span>
                <span className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-600/20 text-cyan-300 border border-cyan-500/30">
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

export function RatingView({ users, friendsIds, session, onToggleFriend, onInspectUser, t }: any) {
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  const filtered = users.filter((u: any) => {
    if (countryFilter !== 'ALL' && u.country !== countryFilter) return false;
    if (query && !u.username?.toLowerCase().includes(query.toLowerCase()) && !u.institution?.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchUser} className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none" />
        </div>
        <select value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-200">
          <option value="ALL">🌍 Все страны</option>
          {Object.entries(COUNTRIES).map(([code, label]) => (
            <option key={code} value={code}>{label}</option>
          ))}
        </select>
      </div>

      <div className="bg-slate-900/95 border border-slate-800 rounded-2xl divide-y divide-slate-800/60">
        {filtered.map((u: any, i: number) => {
          const isFriend = friendsIds.includes(u.id);
          return (
            <div key={u.id} className="p-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                <span className="font-mono text-sm text-slate-500 w-7">#{i + 1}</span>
                <div>
                  <button onClick={() => onInspectUser && onInspectUser(u)} className="font-bold text-cyan-300 hover:underline text-base">
                    {u.username}
                  </button>
                  <div className="text-xs text-slate-400 mt-0.5">
{COUNTRIES[u.country] || u.country} {u.institution ? '• Учебное заведение: ' + u.institution : ''}
</div>
</div>
</div>
<div className="flex items-center gap-4">
{session?.user && session.user.id !== u.id && (
<button
onClick={() => onToggleFriend(u.id)}
className={'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ' + (isFriend ? 'bg-emerald-950 border-emerald-600 text-emerald-300' : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white')}
>
{isFriend ? <Check className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
{isFriend ? 'В друзьях' : 'В друзья'}
</button>
)}
{u.rating || 'Unrated'}
</div>
</div>
);
})}
</div>
</div>
);
}
export function AdminView({ users, profile, onCreateProblem, onRefresh }: any) {
const [adminTab, setAdminTab] = useState<'problem' | 'contest' | 'mods'>('problem');
// Поля новой задачи в архив
const [title, setTitle] = useState('');
const [diff, setDiff] = useState(1000);
const [style, setStyle] = useState('classic');
const [tags, setTags] = useState('math, greedy');
const [statement, setStatement] = useState('');
const [samples, setSamples] = useState([{ input: '', output: '' }]);
// Поля нового контеста + создание НОВЫХ эксклюзивных задач для этого контеста
const [cTitle, setCTitle] = useState('');
const [cDiv, setCDiv] = useState('Div. 2');
const [cOrg, setCOrg] = useState(profile?.username || 'TrackCP Team');
const [cStart, setCStart] = useState('');
const [cDur, setCDur] = useState(120);
const [contestTasks, setContestTasks] = useState([
{ title: '', diff: 800, style: 'classic', tags: 'math', statement: '', input: '', output: '' }
]);
const addContestTask = () => {
setContestTasks([...contestTasks, { title: '', diff: 1200, style: 'classic', tags: 'dp', statement: '', input: '', output: '' }]);
};
const updateContestTask = (idx: number, field: string, val: any) => {
const copy: any[] = [...contestTasks];
copy[idx][field] = val;
setContestTasks(copy);
};
const handleProblemSubmit = (e: React.FormEvent) => {
e.preventDefault();
onCreateProblem({ title, diff, style, tags, statement, samples });
setTitle('');
setStatement('');
setSamples([{ input: '', output: '' }]);
};
async function handleContestSubmit(e: React.FormEvent) {
e.preventDefault();
if (!cStart) return alert('Выберите дату и время старта!');
const startIso = new Date(cStart).toISOString();
const endIso = new Date(new Date(cStart).getTime() + Number(cDur) * 60000).toISOString();
const { data: contest, error } = await supabase.from('contests').insert({
title: cTitle,
division: cDiv,
organizer: cOrg,
start_time: startIso,
end_time: endIso,
duration_minutes: Number(cDur),
created_by: profile?.id,
}).select().single();
if (!error && contest) {
// Создаем каждую новую задачу контеста (is_public: false, чтобы не светить до старта!)
for (let i = 0; i < contestTasks.length; i++) {
const ct = contestTasks[i];
const slug = ct.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-c-' + Date.now() + i;
const { data: prob } = await supabase.from('problems').insert({
slug,
title: ct.title,
difficulty: Number(ct.diff),
style: ct.style,
tags: ct.tags.split(',').map((s) => s.trim()).filter(Boolean),
statement: ct.statement,
samples: [{ input: ct.input, output: ct.output }],
hidden_tests: [{ input: ct.input, output: ct.output }],
is_public: false,
author_id: profile?.id,
}).select().single();
if (prob) {
await supabase.from('contest_problems').insert({
contest_id: contest.id,
problem_id: prob.id,
problem_index: String.fromCharCode(65 + i),
});
}
}
setCTitle('');
setContestTasks([{ title: '', diff: 800, style: 'classic', tags: 'math', statement: '', input: '', output: '' }]);
alert('Контест и его новые задачи созданы!');
onRefresh && onRefresh();
} else {
alert(error?.message || 'Ошибка');
}
}
async function handleRoleChange(userId: string, newRole: string) {
await supabase.from('profiles').update({ role: newRole }).eq('id', userId);
onRefresh && onRefresh();
}
return (
<div className="space-y-4">
<div className="flex gap-2 bg-slate-900/95 border border-slate-800 p-2.5 rounded-2xl">
<button onClick={() => setAdminTab('problem')} className={'px-4 py-2.5 rounded-xl text-sm font-bold ' + (adminTab === 'problem' ? 'bg-amber-600 text-white' : 'text-slate-300')}>
+ Задача в архив
</button>
<button onClick={() => setAdminTab('contest')} className={'px-4 py-2.5 rounded-xl text-sm font-bold ' + (adminTab === 'contest' ? 'bg-amber-600 text-white' : 'text-slate-300')}>
+ Создать контест с новыми задачами
</button>
{profile?.role === 'admin' && (
<button onClick={() => setAdminTab('mods')} className={'px-4 py-2.5 rounded-xl text-sm font-bold ' + (adminTab === 'mods' ? 'bg-amber-600 text-white' : 'text-slate-300')}>
Модераторы
</button>
)}
</div>
{adminTab
=== 'problem' && (
<form onSubmit={handleProblemSubmit} className="bg-slate-900/95 border border-amber-500/30 rounded-2xl p-6 space-y-4">
<h2 className="text-lg font-bold text-amber-300 flex items-center gap-2">
<PlusCircle className="w-5 h-5" /> Новая задача в общий архив
</h2>
<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
<input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Название задачи" className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
<input type="number" value={diff} onChange={(e) => setDiff(Number(e.target.value))} placeholder="Сложность" className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
<select value={style} onChange={(e) => setStyle(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white">
<option value="classic">classic</option>
<option value="debug">debug</option>
<option value="optimize">optimize</option>
<option value="constructive">constructive</option>
</select>
</div>
<input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Теги через запятую" className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
<textarea required rows={4} value={statement} onChange={(e) => setStatement(e.target.value)} placeholder="Условие задачи..." className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3.5 text-sm text-white" />
<div className="space-y-3">
<div className="flex items-center justify-between">
<span className="text-xs font-bold text-slate-300">Примеры и тесты ({samples.length})</span>
<button type="button" onClick={() => setSamples([...samples, { input: '', output: '' }])} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 text-xs font-bold">
<Plus className="w-3.5 h-3.5" /> Добавить еще пример
</button>
</div>
{samples.map((s, idx) => (
<div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/70 border border-slate-800">
<textarea required rows={2} value={s.input} onChange={(e) => { const c = [...samples]; c[idx].input = e.target.value; setSamples(c); }} placeholder={'Ввод #' + (idx + 1)} className="bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs font-mono text-white" />
<textarea required rows={2} value={s.output} onChange={(e) => { const c = [...samples]; c[idx].output = e.target.value; setSamples(c); }} placeholder={'Вывод #' + (idx + 1)} className="bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs font-mono text-white" />
</div>
))}
</div>
<button type="submit" className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 font-bold text-sm text-white">
Опубликовать задачу
</button>
</form>
)}
{adminTab === 'contest' && (
<form onSubmit={handleContestSubmit} className="bg-slate-900/95 border border-cyan-500/30 rounded-2xl p-6 space-y-5">
<h2 className="text-lg font-bold text-cyan-300 flex items-center gap-2">
<Calendar className="w-5 h-5" /> Создать контест и новые задачи раунда
</h2>
<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
<input required value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="Название раунда" className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
<input value={cDiv} onChange={(e) => setCDiv(e.target.value)} placeholder="Дивизион (Div. 2)" className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
<input value={cOrg} onChange={(e) => setCOrg(e.target.value)} placeholder="Организатор" className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
</div>
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
<div>
<label className="text-xs text-slate-400 block mb-1">Дата и время начала</label>
<input required type="datetime-local" value={cStart} onChange={(e) => setCStart(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
</div>
<div>
<label className="text-xs text-slate-400 block mb-1">Длительность (минут)</label>
<input type="number" value={cDur} onChange={(e) => setCDur(Number(e.target.value))} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white" />
</div>
</div>
<div className="space-y-4 pt-2 border-t border-slate-800">
<div className="flex items-center justify-between">
<span className="text-sm font-bold text-white">Новые задачи этого раунда ({contestTasks.length})</span>
<button type="button" onClick={addContestTask} className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold">
<Plus className="w-4 h-4" /> + Добавить задачу ({String.fromCharCode(65 + contestTasks.length)})
</button>
</div>
{contestTasks.map((ct, idx) => (
<div key={idx} className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-3">
<div className="flex items-center justify-between">
<span className="font-bold text-cyan-400 text-sm">Задача {String.fromCharCode(65 + idx)}</span>
{contestTasks.length > 1 && (
<button type="button" onClick={() => setContestTasks(contestTasks.filter((_, i) => i !== idx))} className="text-red-400 text-xs flex items-center gap-1">
<Trash2 className="w-3.5 h-3.5" /> Удалить
</button>
)}
</div>
<div className="grid grid-cols-1 md:grid-cols-3 gap-3">
<input required value={ct.title} onChange={(e) => updateContestTask(idx, 'title', e.target.value)} placeholder="Название задачи" className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white" />
<input type="number" value={ct.diff} onChange={(e) => updateContestTask(idx, 'diff', e.target.value)} placeholder="Сложность" className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white" />
<input value={ct.tags} onChange={(e) => updateContestTask(idx, 'tags', e.target.value)} placeholder="Теги (math, dp)" className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white" />
</div>
<textarea required rows={3} value={ct.statement} onChange={(e) => updateContestTask(idx, 'statement', e.target.value)} placeholder="Условие задачи..." className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white" />
<div className="grid grid-cols-2 gap-3">
<textarea required rows={2} value={ct.input} onChange={(e) => updateContestTask(idx, 'input', e.target.value)} placeholder="Тест: входные данные" className="bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs font-mono text-white" />
<textarea required rows={2} value={ct.output} onChange={(e) => updateContestTask(idx, 'output', e.target.value)} placeholder="Тест: правильный ответ" className="bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs font-mono text-white" />
</div>
</div>
))}
</div>
<button type="submit" className="px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 font-bold text-sm text-white">
Запланировать контест
</button>
</form>
)}
{adminTab === 'mods' && profile?.role === 'admin' && (
<div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-6 space-y-3">
<h2 className="text-lg font-bold text-white flex items-center gap-2">
<Shield className="w-5 h-5 text-amber-400" /> Назначение модераторов
</h2>
{users.map((u: any) => (
<div key={u.id} className="flex items-center justify-between py-2.5 border-b border-slate-800/60 text-sm">
<span className="font-bold text-white">{u.username}</span>
<select value={u.role} onChange={(e) => handleRoleChange(u.id, e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs">
<option value="user">user</option>
<option value="moderator">moderator</option>
<option value="admin">admin</option>
</select>
</div>
))}
</div>
)}
</div>
);
}
