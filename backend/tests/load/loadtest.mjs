// Simple load/stress test for the HealthSync API.
// Usage: node loadtest.mjs <total> <concurrency> [url]
const total = Number(process.argv[2] ?? 50);
const concurrency = Number(process.argv[3] ?? 10);
const url = process.argv[4] ?? 'http://127.0.0.1:8000/api/healthsync';

const results = { ok: 0, fail: 0, times: [] };

async function one() {
  const start = performance.now();
  try {
    const res = await fetch(url);
    await res.text();
    results[res.ok ? 'ok' : 'fail'] += 1;
  } catch {
    results.fail += 1;
  }
  results.times.push(performance.now() - start);
}

const started = performance.now();

async function worker(count) {
  for (let i = 0; i < count; i += 1) {
    await one();
  }
}

const perWorker = Math.ceil(total / concurrency);
await Promise.all(Array.from({ length: concurrency }, () => worker(perWorker)));

const elapsed = (performance.now() - started) / 1000;
const sorted = results.times.sort((a, b) => a - b);
const pct = (p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];

console.log(JSON.stringify({
  total: results.ok + results.fail,
  ok: results.ok,
  fail: results.fail,
  concurrency,
  elapsed_s: Number(elapsed.toFixed(2)),
  req_per_sec: Number(((results.ok + results.fail) / elapsed).toFixed(1)),
  latency_ms: {
    avg: Number((sorted.reduce((a, b) => a + b, 0) / sorted.length).toFixed(1)),
    p50: Number(pct(0.5).toFixed(1)),
    p95: Number(pct(0.95).toFixed(1)),
    max: Number(sorted[sorted.length - 1].toFixed(1)),
  },
}, null, 2));
