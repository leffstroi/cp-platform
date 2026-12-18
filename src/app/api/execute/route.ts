import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { language, code, tests } = await req.json();
    let maxTime = 0;
    const apiUrl = ["https:", "", "wandbox.org", "api", "compile.json"].join("/");

    for (let i = 0; i < tests.length; i++) {
      const t = tests[i];
      const start = Date.now();
      const compiler = language === 'cpp' ? 'gcc-head' : 'cpython-3.12.7';

      const res = await fetch(apiUrl, {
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
        return NextResponse.json({ verdict: 'CE', error: data.compiler_error, passed: 0, total: tests.length, timeMs: elapsed });
      }
      if (data.program_error) {
        return NextResponse.json({ verdict: 'RE', error: data.program_error, passed: i, total: tests.length, timeMs: elapsed });
      }

      const actual = (data.program_message || '').trim();
      const expected = (t.output || '').trim();

      if (tests.length === 1 && expected === '') {
        return NextResponse.json({ verdict: 'OK', actual, timeMs: elapsed });
      }

      if (actual !== expected) {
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
    }

    return NextResponse.json({
      verdict: 'AC',
      passed: tests.length,
      total: tests.length,
      timeMs: maxTime,
    });
  } catch (err: any) {
    return NextResponse.json({ verdict: 'RE', error: err.message }, { status: 500 });
  }
}
