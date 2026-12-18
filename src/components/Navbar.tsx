'use client';

import React from 'react';
import { Trophy, Code2, ShieldAlert, Newspaper, Flame, Users, User, LogOut } from 'lucide-react';

export default function Navbar({
  lang, setLang, tab, setTab, setActiveProblem, session, profile, isModOrAdmin, t, onLoginClick, onLogout
}: any) {
  const navItems = [
    { id: 'news', label: t.news, icon: Newspaper },
    { id: 'problems', label: t.problems, icon: Code2 },
    { id: 'contests', label: t.contests, icon: Flame },
    { id: 'rating', label: t.rating, icon: Trophy },
    { id: 'friends', label: t.friends, icon: Users },
  ];

  return (
    <header className="border-b border-slate-800/80 bg-slate-900/90 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <button onClick={() => { setActiveProblem(null); setTab('news'); }} className="flex items-center gap-2 text-left">
            <span className="text-2xl font-black tracking-tight bg-gradient-to-r from-white via-cyan-200 to-emerald-300 bg-clip-text text-transparent">
              TrackCP
            </span>
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              🎄 2027
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => { setActiveProblem(null); setTab(item.id); }}
                  className={'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ' + (isActive ? 'bg-cyan-600 text-white' : 'text-slate-300 hover:bg-slate-800')}
                >
                  <Icon className="w-4 h-4" /> {item.label}
                </button>
              );
            })}

            {isModOrAdmin && (
              <button
                onClick={() => { setActiveProblem(null); setTab('admin'); }}
                className={'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ' + (tab === 'admin' ? 'bg-amber-600 text-white' : 'text-amber-400 hover:bg-slate-800')}
              >
                <ShieldAlert className="w-4 h-4" /> {t.modPanel}
              </button>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-1">
            <button
              onClick={() => setLang('ru')}
              className={'px-2 py-1 rounded-md text-xs font-semibold transition ' + (lang === 'ru' ? 'bg-slate-800 text-white' : 'text-slate-400')}
            >
              🇷🇺 RU
            </button>
            <button
              onClick={() => setLang('en')}
              className={'px-2 py-1 rounded-md text-xs font-semibold transition ' + (lang === 'en' ? 'bg-slate-800 text-white' : 'text-slate-400')}
            >
              🇺🇸 EN
            </button>
          </div>

          {session ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => { setActiveProblem(null); setTab('profile'); }}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-sm font-medium border border-slate-700"
              >
                <User className="w-4 h-4 text-cyan-400" />
                <span>{profile?.username || 'Profile'}</span>
              </button>
              <button onClick={onLogout} className="p-2 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-800">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onLoginClick}
              className="bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 px-4 py-2 rounded-lg text-sm font-semibold text-white"
            >
              {t.login}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
