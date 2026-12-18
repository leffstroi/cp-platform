'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { TRANSLATIONS, STARTER_PROBLEMS } from '@/lib/data';
import Navbar from '@/components/Navbar';
import { NewsView, ProblemsView, RatingView, AdminView } from '@/components/MainViews';
import ProblemSolver from '@/components/ProblemSolver';
import UserProfile from '@/components/UserProfile';
import { Trophy, Snowflake, CheckCircle2 } from 'lucide-react';

export default function Home() {
  const [lang, setLang] = useState<'ru' | 'en'>('ru');
  const t = TRANSLATIONS[lang];

  const [tab, setTab] = useState('news');
  const [activeProblem, setActiveProblem] = useState<any | null>(null);
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);

  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [institution, setInstitution] = useState('');
  const [authError, setAuthError] = useState('');

  const [news, setNews] = useState<any[]>([]);
  const [problems, setProblems] = useState<any[]>(STARTER_PROBLEMS);
  const [users, setUsers] = useState<any[]>([]);
  const [solvedList, setSolvedList] = useState<any[]>([]);
  const [isRegisteredContest, setIsRegisteredContest] = useState(false);

  // 25 снежинок по всему экрану
  const snowflakes = Array.from({ length: 25 }, (_, i) => ({
    id: i,
    left: ((i * 37) % 96) + 2 + '%',
    top: ((i * 53) % 90) + 5 + '%',
    size: i % 3 === 0 ? 'w-6 h-6' : 'w-4 h-4',
  }));

  useEffect(() => {
    initApp();
  }, []);

  async function initApp() {
    const { data: { session } } = await supabase.auth.getSession();
    setSession(session);
    if (session?.user) {
      loadUserProfile(session.user.id);
      loadUserSolved(session.user.id);
      checkContestReg(session.user.id);
    }

    const { data: newsData } = await supabase.from('news').select('*').order('created_at', { ascending: false });
    if (newsData && newsData.length > 0) setNews(newsData);

    const { data: dbProblems } = await supabase.from('problems').select('*').eq('is_public', true);
    if (dbProblems && dbProblems.length > 0) {
      const formatted = dbProblems.map((p: any) => ({
        id: p.id,
        title: p.title,
        difficulty: p.difficulty,
        style: p.style,
        tags: p.tags || [],
        statement: p.statement || p.statement_md,
        sampleInput: '1 2',
        sampleOutput: '3',
        starterCode: p.starter_code || STARTER_PROBLEMS[0].starterCode,
      }));
      setProblems([...STARTER_PROBLEMS, ...formatted]);
    }

    const { data: profs } = await supabase.from('profiles').select('*').order('rating', { ascending: false });
    if (profs) setUsers(profs);
  }

  async function loadUserProfile(userId: string) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (data) setProfile(data);
  }

  async function loadUserSolved(userId: string) {
    const { data } = await supabase.from('user_solved').select('*').eq('user_id', userId);
    if (data) setSolvedList(data);
  }

  async function checkContestReg(userId: string) {
    const { data } = await supabase.from('contest_registrations').select('*').eq('user_id', userId).eq('contest_id', 1).single();
    if (data) setIsRegisteredContest(true);
  }

  async function handleRegisterContest() {
    if (!session?.user) return setShowAuth(true);
    const { error } = await supabase.from('contest_registrations').insert({ contest_id: 1, user_id: session.user.id });
    if (!error) setIsRegisteredContest(true);
  }

  async function handleProblemSolved(problemId: number) {
    const prob = problems.find((p) => p.id === problemId);
    if (!prob) return;
    const today = new Date().toISOString().split('T')[0];
    const newItem = { problem_id: prob.id, problem_title: prob.title, difficulty: prob.difficulty, solved_date: today };

    setSolvedList((prev) => (prev.some((x) => x.problem_id === problemId) ? prev : [...prev, newItem]));

    if (session?.user) {
      await supabase.from('user_solved').upsert({
        user_id: session.user.id,
        problem_id: prob.id,
        problem_title: prob.title,
        difficulty: prob.difficulty,
        solved_date: today,
      }, { onConflict: 'user_id,problem_id' });
    }
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (authMode === 'register') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username: username || email.split('@')[0], full_name: username } },
      });
      if (error) return setAuthError(error.message);
      if (data.user) {
        await supabase.from('profiles').update({ institution, country: 'KG' }).eq('id', data.user.id);
        setSession(data.session);
        loadUserProfile(data.user.id);
        setShowAuth(false);
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return setAuthError(error.message);
      setSession(data.session);
      if (data.user) {
        loadUserProfile(data.user.id);
        loadUserSolved(data.user.id);
        checkContestReg(data.user.id);
      }
      setShowAuth(false);
    }
  }

  async function handleCreateProblem(form: any) {
    const slug = form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now();
    const tagsArray = form.tags.split(',').map((s: string) => s.trim()).filter(Boolean);
    const { data, error } = await supabase
      .from('problems')
      .insert({
        slug,
        title: form.title,
        difficulty: Number(form.diff),
        style: form.style,
        tags: tagsArray,
        statement: form.statement,
        is_public: true,
        author_id: profile?.id,
      })
      .select()
      .single();

    if (!error && data) {
      setProblems((prev) => [
        ...prev,
        {
          id: data.id,
          title: data.title,
          difficulty: data.difficulty,
          style: data.style,
          tags: data.tags,
          statement: form.statement,
          sampleInput: form.sampleIn,
          sampleOutput: form.sampleOut,
          starterCode: STARTER_PROBLEMS[0].starterCode,
        },
      ]);
      setTab('problems');
    } else {
      alert(error?.message || 'Error');
    }
  }

  const isModOrAdmin = profile?.role === 'admin' || profile?.role === 'moderator';
  const solvedIds = solvedList.map((x) => x.problem_id);

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 relative overflow-x-hidden">
      <div className="h-1.5 w-full bg-gradient-to-r from-red-500 via-amber-400 via-emerald-400 via-cyan-400 to-purple-500 animate-pulse" />

      <div className="pointer-events-none fixed inset-0 overflow-hidden opacity-25 z-0">
        {snowflakes.map((s) => (
          <Snowflake
            key={s.id}
            style={{ left: s.left, top: s.top }}
            className={s.size + ' text-cyan-200 absolute animate-pulse'}
          />
        ))}
      </div>

      <Navbar
        lang={lang}
        setLang={setLang}
        tab={tab}
        setTab={setTab}
        setActiveProblem={setActiveProblem}
        session={session}
        profile={profile}
        isModOrAdmin={isModOrAdmin}
        t={t}
        onLoginClick={() => setShowAuth(true)}
        onLogout={async () => { await supabase.auth.signOut(); setSession(null); setProfile(null); setTab('news'); }}
      />

      <main className="max-w-[1600px] mx-auto px-6 py-6 relative z-10">
        {activeProblem ? (
          <ProblemSolver
            problem={activeProblem}
            lang={lang}
            t={t}
            onBack={() => setActiveProblem(null)}
            onSolved={handleProblemSolved}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-9 space-y-6">
              {tab === 'news' && <NewsView news={news} lang={lang} />}
              {tab === 'problems' && <ProblemsView problems={problems} solvedIds={solvedIds} lang={lang} t={t} onSelect={setActiveProblem} />}
              {(tab === 'rating' || tab === 'friends') && <RatingView users={users} lang={lang} t={t} />}
              {tab === 'profile' && (
                <UserProfile
                  profile={profile}
                  solvedList={solvedList}
                  lang={lang}
                  t={t}
                  onProfileUpdated={(updated: any) => setProfile(updated)}
                  onOpenProblem={(pid: number) => {
                    const found = problems.find((p) => p.id === pid);
                    if (found) setActiveProblem(found);
                  }}
                />
              )}
              {tab === 'admin' && isModOrAdmin && <AdminView onCreate={handleCreateProblem} lang={lang} t={t} />}
              {tab === 'contests' && (
<div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
<div>
<span className="text-xs font-bold text-emerald-400 uppercase">Rated Round #1</span>
<h2 className="text-xl font-bold text-white mt-1">TrackCP New Year Cup 2027 (Div. 2 + Div. 3)</h2>
<p className="text-xs text-slate-400 mt-1">31.12.2026 • 18:00 (UTC+6) • 2 hours</p>
</div>
<div className="flex gap-3">
{isRegisteredContest ? (
<span className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-950 border border-emerald-500/40 text-sm font-bold text-emerald-300">
<CheckCircle2 className="w-4 h-4" /> {lang === 'ru' ? 'Вы зарегистрированы' : 'Registered'}
</span>
) : (
<button onClick={handleRegisterContest} className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-sm font-bold text-white">
{lang === 'ru' ? 'Зарегистрироваться' : 'Register Now'}
</button>
)}
<button onClick={() => setTab('problems')} className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold text-white">
{lang === 'ru' ? 'Архив задач' : 'Practice'}
</button>
</div>
</div>
)}
</div>
<aside className="lg:col-span-3 space-y-6">
<div
onClick={() => setTab('contests')}
className="bg-slate-900/90 border border-slate-800 hover:border-cyan-500/50 rounded-2xl p-5 space-y-3 cursor-pointer transition"
>
<div className="flex items-center justify-between">
<span className="text-xs font-bold uppercase text-cyan-400">{t.upcomingContest}</span>
{isRegisteredContest && <span className="text-[11px] text-emerald-400 font-bold">✓ Reg</span>}
</div>
<div className="font-bold text-white text-sm">TrackCP New Year Cup 2027</div>
<div className="text-xs text-slate-400">31.12.2026 • 18:00 (UTC+6)</div>
<button
onClick={(e) => { e.stopPropagation(); handleRegisterContest(); }}
className="w-full py-2 rounded-lg bg-cyan-600/20 hover:bg-cyan-600 text-cyan-300 hover:text-white border border-cyan-500/30 text-xs font-bold transition"
>
{isRegisteredContest
? (lang === 'ru' ? 'Вы участвуете ✓' : 'Registered ✓')
: (lang === 'ru' ? 'Зарегистрироваться →' : 'Register →')}
</button>
</div>
<div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
<div className="text-xs font-bold uppercase text-amber-400 flex items-center gap-1.5">
<Trophy className="w-4 h-4" /> {t.topUsers}
</div>
{users.slice(0, 5).map((u, idx) => (
<div key={u.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-800/60 last:border-0">
<span className="text-slate-300">{idx + 1}. {u.username}</span>
<span className="font-mono font-bold text-amber-400">{u.rating || 'Unrated'}</span>
</div>
))}
</div>
</aside>
</div>
)}
</main>
{showAuth && (
<div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4">
<div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4">
<div className="flex justify-between items-center">
<h3 className="text-lg font-bold text-white">{authMode === 'login' ? t.login : 'Регистрация'}</h3>
<button onClick={() => setShowAuth(false)} className="text-slate-400 hover:text-white">✕</button>
</div>
{authError && <div className="p-2 rounded bg-red-950 text-xs text-red-200">{authError}</div>}
<form onSubmit={handleAuth} className="space-y-3">
{authMode === 'register' && (
<>
<input required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Никнейм" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
<input value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="Лицей / Школа" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
</>
)}
<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
<input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Пароль" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
<button type="submit" className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 font-bold text-sm text-white">
{authMode === 'login' ? 'Войти' : 'Создать аккаунт'}
</button>
</form>
<button onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')} className="w-full text-center text-xs text-cyan-400">
{authMode === 'login' ? 'Нет аккаунта? Зарегистрироваться' : 'Уже есть аккаунт? Войти'}
</button>
</div>
</div>
)}
</div>
);
}
