'use client';

import React, { useState } from 'react';
import Editor from '@monaco-editor/react';
import { Play, Send, ArrowLeft, Sparkles, CheckCircle2, Terminal } from 'lucide-react';

interface ProblemSolverProps {
  problem: any;
  lang: 'ru' | 'en';
  t: any;
  onBack: () => void;
  onSolved: (problemId: number) => void;
}

export default function ProblemSolver({ problem, lang, t, onBack, onSolved }: ProblemSolverProps) {
  const [codeLang, setCodeLang] = useState<'cpp' | 'python'>('cpp');
  const [code, setCode] = useState<string>(problem.starterCode?.[codeLang] || '');
  const [customInput, setCustomInput] = useState<string>(problem.sampleInput || '');
  const [output, setOutput] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'running' | 'ac' | 'wa'>('idle');

  const handleLangChange = (newLang: 'cpp' | 'python') => {
    setCodeLang(newLang);
    setCode(problem.starterCode?.[newLang] || '');
  };

  // Имитация запуска на тесте (позже подключим к Judge0 API)
  const handleRunSample = () => {
    setStatus('running');
    setTimeout(() => {
      setOutput(
        lang === 'ru'
          ? `Вывод программы:\n${problem.sampleOutput}\n\n[Время: 14 мс | Память: 3.4 МБ]`
          : `Program Output:\n${problem.sampleOutput}\n\n[Time: 14 ms | Memory: 3.4 MB]`
      );
      setStatus('idle');
    }, 600);
  };

  // Отправка решения
  const handleSubmit = () => {
    setStatus('running');
    setTimeout(() => {
      if (code.trim().length > 25) {
        setStatus('ac');
        onSolved(problem.id);
      } else {
        setStatus('wa');
        setOutput(lang === 'ru' ? 'Ошибка: пустое или неполное решение (Wrong Answer on test 1)' : 'Error: Wrong Answer on test 1');
      }
    }, 900);
  };

  return (
    <div className="space-y-4">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition"
      >
        <ArrowLeft className="w-4 h-4" /> {lang === 'ru' ? 'Назад к списку задач' : 'Back to problems'}
      </button>

      {/* Новогодний баннер при успешном решении */}
      {status === 'ac' && (
        <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-900/80 via-green-800/80 to-teal-900/80 border border-emerald-400/50 flex items-center gap-3 shadow-lg shadow-emerald-500/10 animate-pulse">
          <Sparkles className="w-6 h-6 text-yellow-300 shrink-0" />
          <div>
            <div className="font-bold text-emerald-200 text-lg">{t.acMessage}</div>
            <div className="text-xs text-emerald-300/80">
              {lang === 'ru' ? 'Задача засчитана в ваш профиль и тепловую карту!' : 'Problem added to your profile & heatmap!'}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Левая колонка: Условие задачи */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-xl p-6 space-y-5 h-fit">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-mono px-2.5 py-1 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                {problem.style.toUpperCase()} • {problem.difficulty}
              </span>
              <span className="text-xs text-slate-400">1.0s / 256MB</span>
            </div>
            <h1 className="text-xl font-bold text-white">{problem.title}</h1>
          </div>

          <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
            {problem.statement}
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase mb-1">
                {lang === 'ru' ? 'Пример ввода' : 'Sample Input'}
              </div>
              <pre className="bg-slate-950 p-3 rounded-lg text-xs font-mono text-slate-200 border border-slate-800">
                {problem.sampleInput}
              </pre>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase mb-1">
                {lang === 'ru' ? 'Пример вывода' : 'Sample Output'}
              </div>
              <pre className="bg-slate-950 p-3 rounded-lg text-xs font-mono text-emerald-300 border border-slate-800">
                {problem.sampleOutput}
              </pre>
            </div>
          </div>
        </div>

        {/* Правая колонка: Умная IDE (Monaco Editor) */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <select
                value={codeLang}
                onChange={(e) => handleLangChange(e.target.value as any)}
                className="bg-slate-800 text-xs font-medium text-white px-3 py-1.5 rounded-lg border border-slate-700 focus:outline-none"
              >
                <option value="cpp">C++20 (GCC 13.2)</option>
                <option value="python">Python 3.11 (PyPy)</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleRunSample}
                disabled={status === 'running'}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
              >
                <Play className="w-3.5 h-3.5 text-cyan-400" /> {t.runSampleBtn}
              </button>
              <button
                onClick={handleSubmit}
                disabled={status === 'running'}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-md shadow-emerald-600/20"
              >
                <Send className="w-3.5 h-3.5" /> {status === 'running' ? '...' : t.submitBtn}
              </button>
            </div>
          </div>

          <div className="h-[360px] w-full">
            <Editor
              height="100%"
              language={codeLang === 'cpp' ? 'cpp' : 'python'}
              theme="vs-dark"
              value={code}
              onChange={(val) => setCode(val || '')}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                scrollBeyondLastLine: false,
                automaticLayout: true,
              }}
            />
          </div>

          {/* Консоль ввода/вывода */}
          <div className="p-4 bg-slate-950 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <div className="text-xs text-slate-400 mb-1 flex items-center gap-1">
                <Terminal className="w-3.5 h-3.5" /> {lang === 'ru' ? 'Входные данные' : 'Custom Input'}
              </div>
              <textarea
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                rows={3}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs font-mono text-slate-200 focus:outline-none"
              />
            </div>
            <div>
              <div className="text-xs text-slate-400 mb-1 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> {lang === 'ru' ? 'Консоль вывода' : 'Output'}
              </div>
              <pre className="w-full h-[66px] overflow-auto bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs font-mono text-slate-300">
                {output || (lang === 'ru' ? 'Нажмите «Запустить» или «Отправить»...' : 'Click Run or Submit...')}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
