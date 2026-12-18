'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { TRANSLATIONS, STARTER_PROBLEMS } from '@/lib/data';
import Navbar from '@/components/Navbar';
import WinterBackdrop from '@/components/WinterBackdrop';
import { NewsView, ProblemsView, RatingView, AdminView } from '@/components/MainViews';
import ContestsView from '@/components/ContestsView';
import { BlogsView, StatusView } from '@/components/CommunityViews';
import ProblemSolver from '@/components/ProblemSolver';
import UserProfile from '@/components/UserProfile';
import { Trophy } from 'lucide-react';

export default function Home() {
  const [lang, setLang] = useState<'ru' | 'en'>('ru');
  const t = TRANSLATIONS[lang];

  const [tab, setTab] = useState('news');
  const [activeProblem, setActiveProblem] = useState<any | null>(null);
  const [activeContest, setActiveContest] = useState<any | null>(null);
  const [inspectedUser, setInspectedUser] = useState<any | null>(null);
  const [inspectedSolved, setInspectedSolved] = useState<any[]>([]);
  const [inspectedHistory, setInspectedHistory] = useState<any[]>([]);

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
  const [posts, setPosts] = useState<any[]>([]);
  const [problems, setProblems] = useState<any[]>(STARTER_PROBLEMS);
  const [contests, setContests] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [friendsIds, setFriendsIds] = useState<string[]>([]);
  const [solvedList, setSolvedList] = useState<any[]>([]);
  const [ratingHistory, setRatingHistory] = useState<any[]>([]);

  useEffect(() => {
    initApp();
  }, []);

  async function initApp() {
    const { data: { session } } = await supabase.auth.getSession();
    setSession(session);
    if (session?.user) {
      loadUserData(session.user.id);
    }

    const { data: newsData } = await supabase.from('news').select('*').order('created_at', { ascending: false });
    if (newsData) setNews(newsData);

    const { data: postsData } = await supabase.from('posts').select('*').order('created_at', { ascending: false });
    if (postsData) setPosts(postsData);

    const { data: dbProblems } = await supabase.from('problems').select('*').eq('is_public', true);
    if (dbProblems && dbProblems.length > 0) {
      const formatted = dbProblems.map((p: any) => ({
        id: p.id,
        title: p.title,
        difficulty: p.difficulty,
        style: p.style,
        tags: p.tags || [],
        statement: p.statement || p.statement_md,
        samples: p.samples && p.samples.length > 0 ? p.samples : [{ input: '1 2', output: '3' }],
        hiddenTests: p.hidden_tests && p.hidden_tests.length > 0 ? p.hidden_tests : p.samples,
        starterCode: p.starter_code || STARTER_PROBLEMS[0].starterCode,
      }));
      setProblems([...STARTER_PROBLEMS, ...formatted]);
    }

    const { data: cData } = await supabase.from('contests').select('*').order('start_time', { ascending: false });
    if (cData) setContests(cData);

    const { data: sData } = await supabase.from('submissions').select('*').order('created_at', { ascending: false }).limit(50);
    if (sData) setSubmissions(sData);

    const { data: profs } = await supabase.from('profiles').select('*').order('rating', { ascending: false });
    if (profs) setUsers(profs);
  }

  async function loadUserData(userId: string) {
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (prof) setProfile(prof);

    const { data: solved } = await supabase.from('user_solved').select('*').eq('user_id', userId);
    if (solved) setSolvedList(solved);

    const { data: hist } = await supabase.from('rating_history').select('*').eq('user_id', userId).order('recorded_at');
    if (hist) setRatingHistory(hist);

    const { data: fr } = await supabase.from('user_friends').select('friend_id').eq('user_id', userId);
    if (fr) setFriendsIds(fr.map((f: any) => f.friend_id));
  }

  async function handleInspectUser(u: any) {
    setInspectedUser(u);
    const { data: solved } = await supabase.from('user_solved').select('*').eq('user_id', u.id);
    setInspectedSolved(solved || []);
    const { data: hist } = await supabase.from('rating_history').select('*').eq('user_id', u.id).order('recorded_at');
    setInspectedHistory(hist || []);
    setTab('inspect');
  }

  async function handleToggleFriend(friendId: string) {
    if (!session?.user) return;
    if (friendsIds.includes(friendId)) {
      await supabase.from('user_friends').delete().eq('user_id', session.user.id).eq('friend_id', friendId);
      setFriendsIds(friendsIds.filter((id) => id !== friendId));
    } else {
      await supabase.from('user_friends').insert({ user_id: session.user.id, friend_id: friendId });
      setFriendsIds([...friendsIds, friendId]);
    }
  }

  async function handleSubmissionResult({ problem, language, code, verdict, timeMs, contestInfo }: any) {
    const contestMinute = contestInfo
      ? Math.max(0, Math.floor((Date.now() - new Date(contestInfo.start_time).getTime()) / 60000))
      : null;

    if (session?.user) {
      await supabase.from('submissions').insert({
        user_id: session.user.id,
        username: profile?.username || 'Coder',
        problem_id: problem.id,
        problem_title: problem.title,
        contest_id: contestInfo ? contestInfo.id : null,
        contest_minute: contestMinute,
        language,
        source_code: code,
        verdict,
        execution_time_ms: timeMs,
      });

      if (verdict === 'AC') {
        const today = new Date().toISOString().split('T')[0];
        await supabase.from('user_solved').upsert({
          user_id: session.user.id,
          problem_id: problem.id,
          problem_title: problem.title,
          difficulty: problem.difficulty,
          solved_date: today,
        }, { onConflict: 'user_id,problem_id' });
        loadUserData(session.user.id);
      }
      initApp();
    }
  }

  async function handleCreateProblem(form: any) {
    const slug = form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now();
    const tagsArray = form.tags.split(',').map((s: string) => s.trim()).filter(Boolean);
    const { error } = await supabase.from('problems').insert({
      slug,
      title: form.title,
      difficulty: Number(form.diff),
      style: form.style,
      tags: tagsArray,
      statement: form.statement,
      samples: form.samples,
      hidden_tests: form.samples,
      is_public: true,
      author_id: profile?.id,
    });
    if (!error) {
      alert('Задача опубликована!');
      initApp();
      setTab('problems');
    } else {
      alert(error.message);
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
        await supabase.from('profiles').update({ institution, country: 'KG', rating: 0 }).eq('id', data.user.id);
        setSession(data.session);
        loadUserData(data.user.id);
        setShowAuth(false);
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return setAuthError(error.message);
      setSession(data.session);
      if (data.user) loadUserData(data.user.id);
      setShowAuth(false);
    }
  }

  const isModOrAdmin = profile?.role === 'admin' || profile?.role === 'moderator';
  const solvedIds = solvedList.map((x) => x.problem_id);
  const upcomingContest = contests.find((c) => new Date(c.end_time).getTime() > Date.now());

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 relative overflow-x-hidden">
      <div className="h-1.5 w-full bg-gradient-to-r from-red-500 via-amber-400 via-emerald-400 via-cyan-400 to-purple-500 animate-pulse" />
      <WinterBackdrop />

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
contestInfo={activeContest}
lang={lang}
t={t}
onBack={() => { setActiveProblem(null); setActiveContest(null); }}
onSubmissionResult={handleSubmissionResult}
/>
) : (
<div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
<div className="lg:col-span-9 space-y-6">
{tab === 'news' && <NewsView news={news} lang={lang} />}
{tab === 'blogs' && <BlogsView posts={posts} session={session} profile={profile} onRefresh={initApp} />}
{tab === 'problems' && <ProblemsView problems={problems} solvedIds={solvedIds} lang={lang} t={t} onSelect={(p: any) => { setActiveContest(null); setActiveProblem(p); }} />}
{tab === 'contests' && (
<ContestsView
contests={contests}
problems={problems}
users={users}
friendsIds={friendsIds}
session={session}
profile={profile}
isModOrAdmin={isModOrAdmin}
lang={lang}
onSolveContestProblem={(p: any, c: any) => { setActiveContest(c); setActiveProblem(p); }}
onRefresh={initApp}
/>
)}
{tab === 'status' && <StatusView submissions={submissions} session={session} isModOrAdmin={isModOrAdmin} />}
{(tab === 'rating' || tab === 'friends') && (
<RatingView
users={tab === 'friends' ? users.filter((u) => friendsIds.includes(u.id)) : users}
friendsIds={friendsIds}
session={session}
onToggleFriend={handleToggleFriend}
onInspectUser={handleInspectUser}
t={t}
/>
)}
{tab === 'profile' && (
<UserProfile
profile={profile}
solvedList={solvedList}
ratingHistory={ratingHistory}
lang={lang}
t={t}
onProfileUpdated={(updated: any) => setProfile(updated)}
onOpenProblem={(pid: number) => {
const found = problems.find((p) => p.id === pid);
if (found) setActiveProblem(found);
}}
/>
)}
{tab === 'inspect' && inspectedUser && (
<UserProfile
profile={inspectedUser}
solvedList={inspectedSolved}
ratingHistory={inspectedHistory}
lang={lang}
t={t}
onOpenProblem={(pid: number) => {
const found = problems.find((p) => p.id === pid);
if (found) setActiveProblem(found);
}}
/>
)}
{tab === 'admin' && isModOrAdmin && (
<AdminView problems={problems} users={users} profile={profile} onCreateProblem={handleCreateProblem} onRefresh={initApp} />
)}
</div>
<aside className="lg:col-span-3 space-y-6">
<div onClick={() => setTab('contests')} className="bg-slate-900/95 border border-slate-800 hover:border-cyan-500/50 rounded-2xl p-5 space-y-2 cursor-pointer transition">
<div className="text-xs font-bold uppercase text-cyan-400">{t.upcomingContest}</div>
{upcomingContest ? (
<>
<div className="font-bold text-white text-sm">{upcomingContest.title}</div>
<div className="text-xs text-slate-400">{new Date(upcomingContest.start_time).toLocaleString()}</div>
</>
) : (
<div className="text-xs text-slate-500">Нет запланированных раундов</div>
)}
</div>
<div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-5 space-y-3">
<div className="text-xs font-bold uppercase text-amber-400 flex items-center gap-1.5">
<Trophy className="w-4 h-4" /> {t.topUsers}
</div>
{users.slice(0, 5).map((u, idx) => (
<div key={u.id} onClick={() => handleInspectUser(u)} className="flex items-center justify-between text-xs py-1 border-b border-slate-800/60 last:border-0 cursor-pointer hover:text-cyan-300">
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
<input value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="Учебное заведение (напр. Маариф)" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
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
