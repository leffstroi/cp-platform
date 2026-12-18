import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { language, code, tests } = await req.json();
    const results = [];
    let allPassed = true;
    let maxTime = 0;

    for (let i = 0; i < tests.length; i++) {
      const t = tests[i];
      const start = Date.now();

      // Используем бесплатный публичный движок выполнения кода Wandbox API
      const compiler = language === 'cpp' ? 'gcc-head' : 'cpython-3.12.7';
      const res = await fetch('https:https://wandbox.org', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          compiler,
          code,
          stdin: t.input || '',
          'compiler-option-raw': language === 'cpp' ? '-O2\n-std=c++20' : '',
        }),
      });

      const data = await res.json();
      const elapsed = Date.now() - start;
      if (elapsed > maxTime) maxTime = elapsed;

      if (data.compiler_error) {
        return NextResponse.json({
          verdict: 'CE',
          error: data.compiler_error,
          passed: 0,
          total: tests.length,
          timeMs: elapsed,
        });
      }

      if (data.program_error) {
        return NextResponse.json({
          verdict: 'RE',
          error: data.program_error,
          passed: i,
          total: tests.length,
          timeMs: elapsed,
        });
      }

      const actual = (data.program_message || '').trim();
      const expected = (t.output || '').trim();

      if (actual !== expected) {
        allPassed = false;
        results.push({ test: i + 1, ok: false, actual, expected });
        return NextResponse.json({
          verdict: 'WA',
          failedTest: i + 1,
          actual,
          expected,
          passed: i,
          total: tests.length,
          timeMs: maxTime,
        });
      }
      results.push({ test: i + 1, ok: true, actual });
    }

    return NextResponse.json({
      verdict: allPassed ? 'AC' : 'WA',
      passed: tests.length,
      total: tests.length,
      timeMs: maxTime,
      output: results[0]?.actual || '',
    });
  } catch (err: any) {
    return NextResponse.json({ verdict: 'RE', error: err.message }, { status: 500 });
  }
}
