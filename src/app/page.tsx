'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { TRANSLATIONS, STARTER_PROBLEMS } from '@/lib/data';
import ProblemSolver from '@/components/ProblemSolver';
import UserProfile from '@/components/UserProfile';
import {
  Trophy, Code2, ShieldAlert, Newspaper, Flame, Users,
  User, LogOut, Sparkles, Search, PlusCircle, Snowflake
} from 'lucide-react';

export default function Home() {
  const [lang, setLang] = useState<'ru' | 'en'>('ru');
  const t = TRANSLATIONS[lang];

  const [tab, setTab] = useState<'news' | 'problems' | 'contests' | 'rating' | 'friends' | 'profile' | 'admin'>('news');
  const [activeProblem, setActiveProblem] = useState<any | null>(null);

  // Пользователь и профиль
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [institution, setInstitution] = useState('');
  const [authError, setAuthError] = useState('');

  // Данные платформы
  const [news, setNews] = useState<any[]>([]);
  const [problems, setProblems] = useState<any[]>(STARTER_PROBLEMS);
  const [users, setUsers] = useState<any[]>([]);
  const [solvedIds, setSolvedIds] = useState<number[]>([]);

  // Фильтры и поиск
  const [diffFilter, setDiffFilter] = useState<string>('ALL');
  const [styleFilter, setStyleFilter] = useState<string>('ALL');
  const [tagFilter, setTagFilter] = useState<string>('ALL');
  const [countryFilter, setCountryFilter] = useState<string>('ALL');
  const [friendQuery, setFriendQuery] = useState<string>('');

  // Форма новой задачи (для админа/модератора)
  const [newTitle, setNewTitle] = useState('');
  const [newDiff, setNewDiff] = useState(1000);
  const [newStyle, setNewStyle] = useState('classic');
  const [newTags, setNewTags] = useState('math, greedy');
  const [newStatement, setNewStatement] = useState('');
  const [newSampleIn, setNewSampleIn] = useState('');
  const [newSampleOut, setNewSampleOut] = useState('');

  useEffect(() => {
    initApp();
  }, []);

  async function initApp() {
    const { data: { session } } = await supabase.auth.getSession();
    setSession(session);
    if (session?.user) loadUserProfile(session.user.id);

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
        setShowAuthModal(false);
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return setAuthError(error.message);
      setSession(data.session);
      if (data.user) loadUserProfile(data.user.id);
      setShowAuthModal(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setTab('news');
  }

  async function handleCreateProblem(e: React.FormEvent) {
    e.preventDefault();
    const slug = `${newTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
    const tagsArray = newTags.split(',').map((s) => s.trim()).filter(Boolean);

    const { data, error } = await supabase
      .from('problems')
      .insert({
        slug,
        title: newTitle,
        difficulty: Number(newDiff),
        style: newStyle,
        tags: tagsArray,
        statement: newStatement,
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
          statement: newStatement,
          sampleInput: newSampleIn,
          sampleOutput: newSampleOut,
          starterCode: STARTER_PROBLEMS[0].starterCode,
        },
      ]);
      setNewTitle('');
      setNewStatement('');
      alert(lang === 'ru' ? 'Задача опубликована!' : 'Problem published!');
      setTab('problems');
    } else {
      alert(error?.message || 'Error');
    }
  }

  const isModOrAdmin = profile?.role === 'admin' || profile?.role === 'moderator';

  const filteredProblems = problems.filter((p) => {
    if (styleFilter !== 'ALL' && p.style !== styleFilter) return false;
    if (tagFilter !== 'ALL' && !p.tags?.includes(tagFilter)) return false;
    if (diffFilter === 'EASY' && p.difficulty > 1000) return false;
    if (diffFilter === 'MEDIUM' && (p.difficulty <= 1000 || p.difficulty > 1400)) return false;
    if (diffFilter === 'HARD' && p.difficulty <= 1400) return false;
    return true;
  });

  const filteredUsers = users.filter((u) => {
    if (countryFilter !== 'ALL' && u.country !== countryFilter) return false;
    if (friendQuery && !u.username?.toLowerCase().includes(friendQuery.toLowerCase()) && !u.institution?.toLowerCase().includes(friendQuery.toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 relative overflow-x-hidden">
      {/* Новогодняя гирлянда сверху */}
      <div className="h-1.5 w-full bg-gradient-to-r from-red-500 via-amber-400 via-emerald-400 via-cyan-400 to-purple-500 animate-pulse" />

      {/* Декоративные снежинки по краям */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden opacity-20">
        <Snowflake className="w-8 h-8 text-cyan-300 absolute top-24 left-6 animate-bounce" />
        <Snowflake className="w-6 h-6 text-white absolute top-64 right-10 animate-pulse" />
        <Snowflake className="w-10 h-10 text-cyan-200 absolute bottom-20 left-12 animate-pulse" />
      </div>

      {/* Шапка сайта */}
      <header className="border-b border-slate-800/80 bg-slate-900/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <button
              onClick={() => { setActiveProblem(null); setTab('news'); }}
              className="flex items-center gap-2 text-left"
            >
              <span className="text-2xl font-black tracking-tight bg-gradient-to-r from-white via-cyan-200 to-emerald-300 bg-clip-text text-transparent">
                TrackCP
              </span>
              <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                🎄 2027
              </span>
            </button>

            <nav className="hidden md:flex items-center gap-1">
              {[
                { id: 'news', label: t.news, icon: Newspaper },
                { id: 'problems', label: t.problems, icon: Code2 },
                { id: 'contests', label: t.contests, icon: Flame },
                { id: 'rating', label: t.rating, icon: Trophy },
                { id: 'friends', label: t.friends, icon: Users },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => { setActiveProblem(null); setTab(item.id as any); }}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                      tab === item.id && !activeProblem
                        ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/20'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {item.label}
                  </button>
                );
              })}

              {/* Кнопка модерации видна ТОЛЬКО админу и модераторам */}
              {isModOrAdmin && (
                <button
                  onClick={() => { setActiveProblem(null); setTab('admin'); }}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                    tab === 'admin' ? 'bg-amber-600 text-white' : 'text-amber-400 hover:bg-slate-800'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4" /> {t.modPanel}
Используйте код с осторожностью.
)}

{/* Правая часть: Флаги RU/EN + Профиль/Вход */}


<button
onClick={() => setLang('ru')}
className={px-2 py-1 rounded-md text-xs font-semibold transition ${ lang === 'ru' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white' }}
>
🇷🇺 RU

<button
onClick={() => setLang('en')}
className={px-2 py-1 rounded-md text-xs font-semibold transition ${ lang === 'en' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white' }}
>
🇺🇸 EN

{session ? (

<button
onClick={() => { setActiveProblem(null); setTab('profile'); }}
className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-sm font-medium border border-slate-700"
>

{profile?.username || 'Profile'}





) : (
<button
onClick={() => setShowAuthModal(true)}
className="bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 px-4 py-2 rounded-lg text-sm font-semibold text-white shadow-md"
>
{t.login}

)}


{/* Основная сетка во всю ширину экрана /}

{activeProblem ? (
<ProblemSolver
problem={activeProblem}
lang={lang}
t={t}
onBack={() => setActiveProblem(null)}
onSolved={(id) => setSolvedIds((prev) => (prev.includes(id) ? prev : [...prev, id]))}
/>
) : (

{/ Левая/центральная основная колонка (8 колонок) /}

{/ НОВОСТИ */}
{tab === 'news' && (



 TrackCP Winter Season 2027


{lang === 'ru'
? 'Тренируйся к олимпиадам в новом формате!'
: 'Train for Olympiads with Next-Gen Problem Styles!'}
{lang === 'ru'
? 'Классические задачи, поиск багов (Debug), ускорение медленных решений (TLE → AC) и встроенный Heatmap прогресса.'
: 'Classic ICPC/IOI tasks, Bug Hunting, Code Optimization (TLE → AC), and built-in progress heatmap.'}
{news.length === 0 ? (


{lang === 'ru' ? '🎄 Добро пожаловать на TrackCP!' : '🎄 Welcome to TrackCP!'}
{lang === 'ru'
? 'Платформа готова к работе. Перейдите во вкладку «Задачи», чтобы попробовать встроенную IDE и решить первую задачу!'
: 'Platform is live! Go to Problems tab to try the built-in IDE and solve your first task!'}
) : (
news.map((item) => (

{lang === 'ru' ? item.title_ru : item.title_en}
{lang === 'ru' ? item.content_ru : item.content_en}
By {item.author_name}

))
)}

)}
{/* АРХИВ ЗАДАЧ С ФИЛЬТРАМИ */}
{tab === 'problems' && (


<select
value={diffFilter}
onChange={(e) => setDiffFilter(e.target.value)}
className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
>
{t.allDifficulties}
800 – 1000 (Easy)
1100 – 1400 (Medium)
1500+ (Hard)
<select
value={styleFilter}
onChange={(e) => setStyleFilter(e.target.value)}
className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
>
{t.allStyles}
Classic (ICPC/IOI)
Debug (Найди баг)
Optimize (TLE → AC)
Constructive
<select
value={tagFilter}
onChange={(e) => setTagFilter(e.target.value)}
className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
>
{t.allTags}
math
binary search
prefix sums
graphs
greedy

{filteredProblems.map((p) => {
const isSolved = solvedIds.includes(p.id);
return (
setActiveProblem(p)}
className={border-b border-slate-800/60 hover:bg-slate-800/50 cursor-pointer transition ${ isSolved ? 'bg-emerald-950/20' : '' }}
>
);
})}

	{lang === 'ru' ? 'Задача' : 'Problem'}	{lang === 'ru' ? 'Стиль' : 'Style'}	{lang === 'ru' ? 'Сложность' : 'Rating'}	
{p.id}			{p.difficulty}	

)}
{/* КОНТЕСТЫ */}
{tab === 'contests' && (



Rated Round #1
TrackCP New Year Cup 2027 (Div. 2 + Div. 3)
{lang === 'ru' ? 'Длительность: 2 часа • 6 задач разных стилей' : 'Duration: 2 hours • 6 diverse tasks'}
<button
onClick={() => setTab('problems')}
className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-bold text-white"
>
{lang === 'ru' ? 'Тренироваться' : 'Practice'}



)}
{/* РЕЙТИНГ И ПОИСК ДРУЗЕЙ */}
{(tab === 'rating' || tab === 'friends') && (




<input
type="text"
value={friendQuery}
onChange={(e) => setFriendQuery(e.target.value)}
placeholder={t.searchUser}
className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none"
/>

<select
value={countryFilter}
onChange={(e) => setCountryFilter(e.target.value)}
className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
>
🌍 All Countries
🇰🇬 Kyrgyzstan (KG)
🇰🇿 Kazakhstan (KZ)
🇷🇺 Russia (RU)
🇺🇿 Uzbekistan (UZ)

{filteredUsers.map((u, i) => (
))}

	{lang === 'ru' ? 'Участник' : 'Coder'}	{lang === 'ru' ? 'Страна / Лицей' : 'Country / School'}	{lang === 'ru' ? 'Рейтинг' : 'Rating'}
{i + 1}
	{u.username}	{u.country} {u.institution ? • ${u.institution} : ''}	{u.rating}

)}
{/* ПРОФИЛЬ С HEATMAP */}
{tab === 'profile' && (
<UserProfile
profile={profile}
solvedIds={solvedIds}
lang={lang}
t={t}
onAvatarUpdated={(url) => setProfile({ ...profile, avatar_url: url })}
/>
)}
{/* ПАНЕЛЬ МОДЕРАТОРА (СКРЫТА ОТ ОБЫЧНЫХ ЮЗЕРОВ) */}
{tab === 'admin' && isModOrAdmin && (


 {t.addProblemTitle}
<input
required
value={newTitle}
onChange={(e) => setNewTitle(e.target.value)}
placeholder="Название задачи"
className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
/>
<input
type="number"
value={newDiff}
onChange={(e) => setNewDiff(Number(e.target.value))}
placeholder="Сложность (800-3500)"
className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
/>
<select
value={newStyle}
onChange={(e) => setNewStyle(e.target.value)}
className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
>
classic
debug
optimize
constructive

<input
value={newTags}
onChange={(e) => setNewTags(e.target.value)}
placeholder="Теги через запятую (dp, two pointers, graphs)"
className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
/>
<textarea
required
rows={4}
value={newStatement}
onChange={(e) => setNewStatement(e.target.value)}
placeholder="Условие задачи (поддерживается Markdown)..."
className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white"
/>
<textarea
rows={2}
value={newSampleIn}
onChange={(e) => setNewSampleIn(e.target.value)}
placeholder="Пример ввода"
className="bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs font-mono text-white"
/>
<textarea
rows={2}
value={newSampleOut}
onChange={(e) => setNewSampleOut(e.target.value)}
placeholder="Пример вывода"
className="bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs font-mono text-white"
/>
{lang === 'ru' ? 'Опубликовать задачу' : 'Publish Problem'}


)}
{/* Правая боковая панель (4 колонки — заполняет пространство как на Codeforces) /}

{/ Мини-профиль или призыв войти */}

{session ? (


<img
src={profile?.avatar_url || https://dicebear.com{profile?.username || 'cp'}}
alt="Avatar"
className="w-12 h-12 rounded-xl bg-slate-800 object-cover"
/>

{profile?.username}
Rating: {profile?.rating || 1200}


<button
onClick={() => setTab('profile')}
className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-cyan-300 transition"
>
{lang === 'ru' ? 'Открыть Heatmap и профиль →' : 'Open Heatmap & Profile →'}


) : (


{lang === 'ru' ? 'Присоединяйся к TrackCP' : 'Join TrackCP'}
{lang === 'ru'
? 'Войдите по почте, чтобы сохранять решения, растить рейтинг и заполнять тепловую карту.'
: 'Sign in with email to track submissions, grow rating, and build your heatmap.'}
<button
onClick={() => setShowAuthModal(true)}
className="w-full py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white"
>
{t.login}


)}
{/* Виджет ближайшего раунда */}

{t.upcomingContest}
TrackCP New Year Cup 2027

{lang === 'ru' ? 'Старт: 31 декабря, 18:00 (UTC+6)' : 'Starts: Dec 31, 18:00 (UTC+6)'}

{/* Виджет Топ-5 участников */}


 {t.topUsers}


{users.slice(0, 5).map((u, idx) => (


{idx + 1}. {u.username}

{u.rating}

))}
{users.length === 0 && (

{lang === 'ru' ? 'Зарегистрируйтесь первым!' : 'Be the first to register!'}

)}




)}
{/* Модальное окно входа / регистрации по почте */}
{showAuthModal && (




{authMode === 'login' ? (lang === 'ru' ? 'Вход в TrackCP' : 'Sign In') : (lang === 'ru' ? 'Регистрация' : 'Create Account')}

<button onClick={() => setShowAuthModal(false)} className="text-slate-400 hover:text-white text-sm">✕
{authError && {authError}}
{authMode === 'register' && (
<>
<input
required
value={username}
onChange={(e) => setUsername(e.target.value)}
placeholder="Никнейм (Handle)"
className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
/>
<input
value={institution}
onChange={(e) => setInstitution(e.target.value)}
placeholder="Лицей / Школа / ВУЗ (необязательно)"
className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
/>
</>
)}
<input
required
type="email"
value={email}
onChange={(e) => setEmail(e.target.value)}
placeholder="Email"
className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
/>
<input
required
type="password"
value={password}
onChange={(e) => setPassword(e.target.value)}
placeholder="Пароль (минимум 6 символов)"
className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
/>

{authMode === 'login' ? (lang === 'ru' ? 'Войти' : 'Sign In') : (lang === 'ru' ? 'Зарегистрироваться' : 'Sign Up')}

<button
onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
className="w-full text-center text-xs text-cyan-400 hover:underline"
>
{authMode === 'login'
? (lang === 'ru' ? 'Нет аккаунта? Зарегистрироваться' : 'No account? Sign Up')
: (lang === 'ru' ? 'Уже есть аккаунт? Войти' : 'Already have an account? Sign In')}



)}

);
}
