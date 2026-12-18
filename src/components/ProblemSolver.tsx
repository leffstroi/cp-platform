'use client';

import React, { useState } from 'react';
import Editor from '@monaco-editor/react';
import { Play, Send, ArrowLeft, Sparkles, Terminal, AlertCircle } from 'lucide-react';

export default function ProblemSolver({ problem, contestInfo, lang, t, onBack, onSubmissionResult }: any) {
  const [codeLang, setCodeLang] = useState<'cpp' | 'python'>('cpp');
  const [code, setCode] = useState<string>(problem.starterCode?.[codeLang] || '');
  const samples = problem.samples && problem.samples.length > 0
    ? problem.samples
    : [{ input: problem.sampleInput || '', output: problem.sampleOutput || '' }];

  const [customInput, setCustomInput] = useState<string>(samples[0]?.input || '');
  const [consoleOut, setConsoleOut] = useState<string>('');
  const [verdict, setVerdict] = useState<string>('IDLE');
  const [loading, setLoading] = useState(false);

  const handleLangChange = (newLang: 'cpp' | 'python') => {
    setCodeLang(newLang);
    setCode(problem.starterCode?.[newLang] || '');
  };

  // Запуск кода на пользовательском вводе
  const handleRunCustom = async () => {
    setLoading(true);
    setVerdict('RUNNING');
    try {
      const res = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: codeLang,
          code,
          tests: [{ input: customInput, output: '' }],
        }),
      });
      const data = await res.json();
      if (data.error) {
        setConsoleOut('Ошибка (CE/RE):\n' + data.error);
      } else {
        setConsoleOut((data.actual || data.output || '') + '\n\n[Время: ' + data.timeMs + ' мс]');
      }
    } catch (e: any) {
      setConsoleOut('Ошибка соединения с компилятором: ' + e.message);
    }
    setVerdict('IDLE');
    setLoading(false);
  };

  // Полная отправка решения на все тесты
  const handleSubmit = async () => {
    setLoading(true);
    setVerdict('RUNNING');
    const allTests = problem.hiddenTests && problem.hiddenTests.length > 0 ? problem.hiddenTests : samples;
    try {
      const res = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: codeLang, code, tests: allTests }),
      });
      const data = await res.json();
      setVerdict(data.verdict);

      if (data.verdict === 'AC') {
        setConsoleOut('Accepted! Пройдено тестов: ' + data.passed + '/' + data.total + ' (' + data.timeMs + ' мс)');
      } else if (data.verdict === 'WA') {
        setConsoleOut('Wrong Answer на тесте #' + data.failedTest + '\nОжидалось: ' + data.expected + '\nВывод: ' + data.actual);
      } else {
        setConsoleOut(data.verdict + ':\n' + (data.error || 'Ошибка выполнения'));
      }

      if (onSubmissionResult) {
        onSubmissionResult({
          problem,
          language: codeLang,
          code,
          verdict: data.verdict,
          timeMs: data.timeMs || 15,
          contestInfo,
        });
      }
    } catch (e: any) {
      setVerdict('RE');
      setConsoleOut(e.message);
    }
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition">
        <ArrowLeft className="w-4 h-4" /> {lang === 'ru' ? 'Назад' : 'Back'}
      </button>

      {verdict === 'AC' && (
        <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-900/90 via-green-800/90 to-teal-900/90 border border-emerald-400/60 flex items-center gap-3 shadow-lg">
          <Sparkles className="w-6 h-6 text-yellow-300 shrink-0" />
          <div>
            <div className="font-bold text-emerald-200 text-lg">{t.acMessage}</div>
            <div className="text-xs text-emerald-300">
              {lang === 'ru' ? 'Решение сохранено в статус посылок и тепловую карту профиля!' : 'Saved to status & profile heatmap!'}
            </div>
          </div>
        </div>
      )}

      {verdict !== 'IDLE' && verdict !== 'RUNNING' && verdict !== 'AC' && (
        <div className="p-4 rounded-xl bg-red-950/90 border border-red-500/50 flex items-center gap-3">
          <AlertCircle className="w-6 h-6 text-red-400 shrink-0" />
          <div className="font-bold text-red-200">Вердикт: {verdict}</div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-slate-900/95 border border-slate-800 rounded-2xl p-6 space-y-5 h-fit">
          <div>
            <div className="flex items-center justify-between mb-2">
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

          <div className="space-y-4 pt-3 border-t border-slate-800">
            {samples.map((s: any, idx: number) => (
              <div key={idx} className="space-y-2 bg-slate-950/70 p-3 rounded-xl border border-slate-800/80">
                <div className="text-xs font-bold text-cyan-400">
                  {lang === 'ru' ? 'Пример #' + (idx + 1) : 'Sample #' + (idx + 1)}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase mb-1">Input</div>
                    <pre className="bg-slate-950 p-2 rounded text-xs font-mono text-slate-200 overflow-x-auto">{s.input}</pre>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase mb-1">Output</div>
                    <pre className="bg-slate-950 p-2 rounded text-xs font-mono text-emerald-300 overflow-x-auto">{s.output}</pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-slate-900/95 border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <select
              value={codeLang}
              onChange={(e) => handleLangChange(e.target.value as any)}
              className="bg-slate-800 text-xs font-medium text-white px-3 py-1.5 rounded-lg border border-slate-700"
            >
              <option value="cpp">C++20 (GCC)</option>
              <option value="python">Python 3.12</option>
            </select>

            <div className="flex items-center gap-2">
              <button
                onClick={handleRunCustom}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                <Play className="w-3.5 h-3.5 text-cyan-400" /> {loading ? '...' : t.runSampleBtn}
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                <Send className="w-3.5 h-3.5" /> {loading ? 'Проверка...' : t.submitBtn}
              </button>
            </div>
          </div>

          <div className="h-[420px] w-full">
            <Editor
              height="100%"
              language={codeLang === 'cpp' ? 'cpp' : 'python'}
              theme="vs-dark"
              value={code}
              onChange={(val) => setCode(val || '')}
              options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true }}
            />
          </div>

          <div className="p-4 bg-slate-950 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <div className="text-xs text-slate-400 mb-1 flex items-center gap-1">
                <Terminal className="w-3.5 h-3.5" /> Входные данные
              </div>
              <textarea
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                rows={3}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs font-mono text-slate-200"
              />
            </div>
            <div>
              <div className="text-xs text-slate-400 mb-1">Вывод компилятора</div>
              <pre className="w-full h-[68px] overflow-auto bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs font-mono text-slate-300">
{consoleOut || 'Готово к запуску...'}
</pre>
</div>
</div>
</div>
</div>
</div>
);
}
