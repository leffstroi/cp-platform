'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { calculateCodeforcesRatingChanges } from '@/lib/data';
import { Flame, Users, Clock, Trophy, CheckCircle2, Lock, Eye, Award, Send } from 'lucide-react';

export default function ContestsView({
  contests, problems, users, friendsIds, session, profile, isModOrAdmin, lang, onSolveContestProblem, onRefresh
}: any) {
  const [selectedContest, setSelectedContest] = useState<any | null>(null);
  const [subTab, setSubTab] = useState<'problems' | 'standings' | 'friends' | 'status' | 'registrants' | 'discuss'>('problems');
  const [registrants, setRegistrants] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [contestProblems, setContestProblems] = useState<any[]>([]);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [inspectCode, setInspectCode] = useState<any | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (selectedContest) loadContestDetails(selectedContest.id);
  }, [selectedContest]);

  async function loadContestDetails(cid: number) {
    const { data: regs } = await supabase.from('contest_registrations').select('user_id').eq('contest_id', cid);
    if (regs) {
      const regUsers = regs.map((r: any) => users.find((u: any) => u.id === r.user_id)).filter(Boolean);
      setRegistrants(regUsers);
    }

    const { data: cp } = await supabase.from('contest_problems').select('*').eq('contest_id', cid).order('problem_index');
    if (cp && cp.length > 0) {
      const mapped = cp.map((item: any) => {
        const fullP = problems.find((p: any) => p.id === item.problem_id);
        return fullP ? { ...fullP, indexLabel: item.problem_index } : null;
      }).filter(Boolean);
      setContestProblems(mapped);
    } else {
      setContestProblems(problems.slice(0, 3).map((p: any, idx: number) => ({ ...p, indexLabel: String.fromCharCode(65 + idx) })));
    }

    const { data: subs } = await supabase.from('submissions').select('*').eq('contest_id', cid).order('created_at', { ascending: false });
    if (subs) setSubmissions(subs);

    const { data: post } = await supabase.from('posts').select('id').eq('contest_id', cid).single();
    if (post) {
      const { data: comms } = await supabase.from('post_comments').select('*').eq('post_id', post.id).order('created_at', { ascending: true });
      if (comms) setComments(comms);
    } else {
      setComments([]);
    }
  }

  async function handleRegister(cid: number) {
    if (!session?.user) return alert(lang === 'ru' ? 'Войдите в аккаунт!' : 'Please sign in!');
    await supabase.from('contest_registrations').insert({ contest_id: cid, user_id: session.user.id });
    if (selectedContest?.id === cid) loadContestDetails(cid);
    onRefresh && onRefresh();
  }

  async function handleRecalculateRating() {
    if (!selectedContest || !isModOrAdmin) return;
    const rows = computeStandings(registrants);
    const changes = calculateCodeforcesRatingChanges(
      rows.map((r: any, idx: number) => ({ userId: r.user.id, oldRating: r.user.rating || 0, rank: idx + 1 }))
    );

    for (const ch of changes) {
      await supabase.from('profiles').update({ rating: ch.newRating, max_rating: Math.max(ch.newRating, ch.oldRating) }).eq('id', ch.userId);
      await supabase.from('rating_history').insert({
        user_id: ch.userId,
        contest_id: selectedContest.id,
        contest_title: selectedContest.title,
        old_rating: ch.oldRating,
        new_rating: ch.newRating,
        rank: ch.rank,
      });
    }
    alert(lang === 'ru' ? 'Рейтинг пересчитан по системе Codeforces!' : 'Ratings updated!');
    onRefresh && onRefresh();
  }

  async function handleSendDiscussion(e: React.FormEvent) {
    e.preventDefault();
    if (!newComment.trim() || !session?.user || !selectedContest) return;
    let { data: post } = await supabase.from('posts').select('id').eq('contest_id', selectedContest.id).single();
    if (!post) {
      const created = await supabase.from('posts').insert({
        author_id: session.user.id,
        author_username: profile?.username || 'Admin',
        contest_id: selectedContest.id,
        title: 'Обсуждение: ' + selectedContest.title,
        content: 'Официальная ветка вопросов и разбора задач.',
      }).select().single();
      post = created.data;
    }
    if (post) {
      await supabase.from('post_comments').insert({
        post_id: post.id,
        author_id: session.user.id,
        author_username: profile?.username || 'User',
        author_role: profile?.role || 'user',
        content: newComment,
      });
      setNewComment('');
      loadContestDetails(selectedContest.id);
    }
  }

  // Подсчет таблицы Standings (решенные задачи + штрафное время по минутам)
  function computeStandings(targetUsers: any[]) {
    return targetUsers.map((u: any) => {
      let solved = 0;
      let penalty = 0;
      const perProblem: Record<number, { solved: boolean; minute: number; wrong: number }> = {};

      contestProblems.forEach((p: any) => {
        const userSubs = submissions.filter((s: any) => s.user_id === u.id && s.problem_id === p.id).reverse();
        let wrong = 0;
        let acMin = -1;
        for (const s of userSubs) {
          if (s.verdict === 'AC') {
            acMin = s.contest_minute ?? 1;
            break;
          } else {
            wrong++;
          }
        }
        if (acMin >= 0) {
          solved++;
          penalty += acMin + wrong * 20;
          perProblem[p.id] = { solved: true, minute: acMin, wrong };
        } else {
          perProblem[p.id] = { solved: false, minute: 0, wrong };
        }
      });

      return { user: u, solved, penalty, perProblem };
    }).sort((a, b) => b.solved - a.solved || a.penalty - b.penalty);
  }

  if (!selectedContest) {
    return (
      <div className="space-y-4">
        {contests.length === 0 ? (
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-8 text-center text-slate-400">
            {lang === 'ru' ? 'Активных контестов пока нет. Админ может создать раунд в панели «Модерация»!' : 'No contests scheduled yet.'}
          </div>
        ) : (
          contests.map((c: any) => {
            const startMs = new Date(c.start_time).getTime();
            const endMs = new Date(c.end_time).getTime();
            const phase = now < startMs ? 'BEFORE' : now <= endMs ? 'RUNNING' : 'FINISHED';

            return (
              <div key={c.id} className="bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 transition">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 text-xs font-bold rounded bg-cyan-950 text-cyan-300 border border-cyan-800">{c.division || 'Div. 2'}</span>
                    <span className="text-xs text-slate-400">Организатор: <b className="text-slate-200">{c.organizer || 'TrackCP'}</b></span>
                    <span className={'text-xs font-bold px-2 py-0.5 rounded ' + (phase === 'RUNNING' ? 'bg-emerald-950 text-emerald-400' : phase === 'BEFORE' ? 'bg-amber-950 text-amber-300' : 'bg-slate-800 text-slate-400')}>
                      {phase === 'RUNNING' ? '● ИДЕТ СЕЙЧАС' : phase === 'BEFORE' ? 'СКОРО СТАРТ' : 'ЗАВЕРШЕН'}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-white">{c.title}</h2>
                  <div className="text-xs text-slate-400 flex items-center gap-4">
                    <span>📅 {new Date(c.start_time).toLocaleString()}</span>
                    <span>⏱ {c.duration_minutes || 120} мин.</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {phase === 'BEFORE' && (
                    <button onClick={() => handleRegister(c.id)} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white">
                      {lang === 'ru' ? 'Зарегистрироваться' : 'Register'}
                    </button>
                  )}
                  <button onClick={() => setSelectedContest(c)} className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white">
                    {lang === 'ru' ? 'Открыть контест →' : 'Enter Contest →'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    );
  }

  const startMs = new Date(selectedContest.start_time).getTime();
  const endMs = new Date(selectedContest.end_time).getTime();
  const phase = now < startMs ? 'BEFORE' : now <= endMs ? 'RUNNING' : 'FINISHED';
  const isUserRegistered = registrants.some((r: any) => r.id === session?.user?.id);
const friendRegistrants = registrants.filter((r: any) => friendsIds.includes(r.id) || r.id === session?.user?.id);
const standingsAll = computeStandings(registrants.length > 0 ? registrants : users);
const standingsFriends = computeStandings(friendRegistrants);
const formatMinute = (m: number) => {
const hh = String(Math.floor(m / 60)).padStart(2, '0');
const mm = String(m % 60).padStart(2, '0');
return hh + ':' + mm;
};
return (
<div className="space-y-4">
<div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
<div>
<button onClick={() => setSelectedContest(null)} className="text-xs text-cyan-400 hover:underline mb-1">← Все контесты</button>
<h1 className="text-xl font-bold text-white">{selectedContest.title} ({selectedContest.division})</h1>
<p className="text-xs text-slate-400">Организатор: {selectedContest.organizer} • Участников: {registrants.length}</p>
</div>
<div className="flex items-center gap-3">
{!isUserRegistered && phase !== 'FINISHED' && (
<button onClick={() => handleRegister(selectedContest.id)} className="px-4 py-2 rounded-xl bg-emerald-600 text-xs font-bold text-white">
Зарегистрироваться
</button>
)}
{isModOrAdmin && phase === 'FINISHED' && (
<button onClick={handleRecalculateRating} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white flex items-center gap-1.5">
<Award className="w-4 h-4" /> Пересчитать рейтинг (CF)
</button>
)}
</div>
</div>
{/* Вкладки внутри контеста */}
<div className="flex flex-wrap gap-2 bg-slate-900/90 border border-slate-800 p-2 rounded-xl">
{[
{ id: 'problems', label: 'Задачи' },
{ id: 'standings', label: 'Положение' },
{ id: 'friends', label: 'Положение друзей' },
{ id: 'status', label: 'Статус посылок' },
{ id: 'registrants', label: 'Зарегистрированные (' + registrants.length + ')' },
{ id: 'discuss', label: 'Обсуждение' },
].map((tItem) => (
<button
key={tItem.id}
onClick={() => setSubTab(tItem.id as any)}
className={'px-3 py-1.5 rounded-lg text-xs font-semibold transition ' + (subTab === tItem.id ? 'bg-cyan-600 text-white' : 'text-slate-300 hover:bg-slate-800')}
>
{tItem.label}
</button>
))}
</div>
{/* 1. ЗАДАЧИ КОНТЕСТА */}
{subTab === 'problems' && (
phase === 'BEFORE' && !isModOrAdmin ? (
<div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-8 text-center space-y-2">
<Clock className="w-10 h-10 text-amber-400 mx-auto" />
<div className="font-bold text-white">Раунд еще не начался</div>
<div className="text-xs text-slate-400">Задачи откроются автоматически в {new Date(selectedContest.start_time).toLocaleTimeString()}</div>
</div>
) : (
<div className="space-y-2">
{contestProblems.map((p: any) => (
<div
key={p.id}
onClick={() => onSolveContestProblem(p, selectedContest)}
className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/50 flex items-center justify-between cursor-pointer"
>
<div className="flex items-center gap-3">
<span className="w-8 h-8 rounded-lg bg-cyan-950 text-cyan-300 font-bold flex items-center justify-center border border-cyan-800">{p.indexLabel}</span>
<span className="font-bold text-white">{p.title}</span>
</div>
<span className="text-xs font-semibold text-cyan-400">Открыть →</span>
</div>
))}
</div>
)
)}
{/* 2 & 3. ПОЛОЖЕНИЕ (ОБЩЕЕ И ДРУЗЕЙ) */}
{(subTab === 'standings' || subTab === 'friends') && (
<div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-x-auto">
<div className="p-4 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400 font-bold">
<span># • Участник</span>
<div className="flex items-center gap-6">
{contestProblems.map((p: any) => <span key={p.id} className="w-14 text-center text-cyan-400">{p.indexLabel}</span>)}
<span className="w-16 text-right">Решено / Штраф</span>
</div>
</div>
{(subTab === 'standings' ? standingsAll : standingsFriends).map((row: any, idx: number) => (
<div key={row.user.id} className="p-4 border-b border-slate-800/60 flex items-center justify-between text-xs">
<div className="flex items-center gap-3">
<span className="font-mono text-slate-500 w-5">{idx + 1}</span>
<span className="font-bold text-white">{row.user.username}</span>
</div>
<div className="flex items-center gap-6">
{contestProblems.map((p: any) => {
const st = row.perProblem[p.id];
return (
<div key={p.id} className="w-14 text-center font-mono">
{st?.solved ? (
<div className="text-emerald-400 font-bold">
+{st.wrong > 0 ? st.wrong : ''}
<div className="text-[10px] text-slate-400">{formatMinute(st.minute)}</div>
</div>
) : st?.wrong > 0 ? (
<span className="text-red-400">-{st.wrong}</span>
) : (
<span className="text-slate-600">.</span>
)}
</div>
);
})}
<div className="w-16 text-right font-mono">
<b className="text-emerald-400">{row.solved}</b> <span className="text-slate-500">({row.penalty})</span>
</div>
</div>
</div>
))}
</div>
)}
{/* 4. СТАТУС ПОСЫЛОК В КОНТЕСТЕ (С МИНУТОЙ СДАЧИ И ПРОВЕРКОЙ КОДА МОДЕРАТОРАМИ ПОСЛЕ РАУНДА) */}
{subTab === 'status' && (
<div className="bg-slate-900/90 border border-slate-800 rounded-2xl divide-y divide-slate-800/60">
{submissions.length === 0 ? (
<div className="p-6 text-center text-xs text-slate-500">Посылок в этом контесте пока нет</div>
) : (
submissions.map((s: any) => {
const canViewCode = s.user_id === session?.user?.id || (isModOrAdmin && phase === 'FINISHED');
return (
<div key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
<div className="flex items-center gap-3">
<span className="font-mono px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
{formatMinute(s.contest_minute ?? 0)}
</span>
<span className="font-bold text-white">{s.username || 'Coder'}</span>
<span className="text-slate-300">{s.problem_title}</span>
<span className="px-2 py-0.5 rounded bg-slate-950 text-slate-400">{s.language}</span>
</div>
<div className="flex items-center gap-3">
<span className={'font-bold ' + (s.verdict === 'AC' ? 'text-emerald-400' : 'text-red-400')}>{s.verdict}</span>
{canViewCode && (
<button onClick={() => setInspectCode(s)} className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300">
<Eye className="w-3.5 h-3.5" /> Код
</button>
)}
</div>
</div>
);
})
)}
</div>
)}
{/* 5. ЗАРЕГИСТРИРОВАННЫЕ УЧАСТНИКИ И ДРУЗЬЯ */}
{subTab === 'registrants' && (
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
<div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-2">
<h3 className="text-sm font-bold text-white">Все зарегистрированные ({registrants.length})</h3>
{registrants.map((u: any) => (
<div key={u.id} className="text-xs text-slate-300 flex justify-between py-1 border-b border-slate-800/60">
<span>{u.username}</span>
<span className="text-amber-400 font-mono">{u.rating || 'Unrated'}</span>
</div>
))}
</div>
<div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-2">
<h3 className="text-sm font-bold text-cyan-300">Зарегистрированные друзья ({friendRegistrants.length})</h3>
{friendRegistrants.map((u: any) => (
<div key={u.id} className="text-xs text-slate-300 flex justify-between py-1 border-b border-slate-800/60">
<span>{u.username}</span>
<span className="text-amber-400 font-mono">{u.rating || 'Unrated'}</span>
</div>
))}
</div>
</div>
)}
{/* 6. ОБСУЖДЕНИЕ КОНТЕСТА (ЗАКРЫТО ВО ВРЕМЯ РАУНДА, ОТКРЫТО ДО И ПОСЛЕ) */}
{subTab === 'discuss' && (
phase === 'RUNNING' ? (
<div className="bg-slate-900/90 border border-red-500/30 rounded-2xl p-8 text-center space-y-2">
<Lock className="w-8 h-8 text-red-400 mx-auto" />
<div className="font-bold text-white">Обсуждение закрыто во время контеста</div>
<div className="text-xs text-slate-400">Вопросы и разбор задач станут доступны сразу после окончания раунда.</div>
</div>
) : (
<div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
<h3 className="font-bold text-white text-sm">Вопросы и обсуждение раунда (отвечают модераторы и авторы)</h3>
<div className="space-y-3 max-h-80 overflow-y-auto">
{comments.map((c: any) => (
<div key={c.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
<div className="flex items-center gap-2">
<b className="text-cyan-300">{c.author_username}</b>
{(c.author_role === 'admin' || c.author_role === 'moderator') && (
<span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">MOD / AUTHOR</span>
)}
</div>
<p className="text-slate-200">{c.content}</p>
</div>
))}
</div>
{session && (
<form onSubmit={handleSendDiscussion} className="flex gap-2">
<input value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Задать вопрос модераторам..." className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white" />
<button type="submit" className="px-4 py-2 rounded-xl bg-cyan-600 text-white text-sm font-bold">
<Send className="w-4 h-4" />
</button>
</form>
)}
</div>
)
)}
{/* Модалка просмотра исходного кода */}
{inspectCode && (
<div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
<div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 space-y-3">
<div className="flex justify-between items-center">
<div className="font-bold text-white text-sm">{inspectCode.username} • {inspectCode.problem_title} ({inspectCode.language})</div>
<button onClick={() => setInspectCode(null)} className="text-slate-400 hover:text-white">✕</button>
</div>
<pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-slate-200 max-h-96 overflow-auto border border-slate-800">
{inspectCode.source_code}
</pre>
</div>
</div>
)}
</div>
);
}
