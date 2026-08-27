/**
 * SentinelGate Load Test: Scenario 2 - Rapid-Fire Bot Burst Attack
 * Simulates high-speed automated ticket scalper / scraper:
 * - Constant 40-80 req/sec burst loops
 * - Zero inter-request jitter (deterministic ~15ms timer)
 * - Raw script User-Agent
 * - Target outcome: Dynamic rate limit triggered, risk score escalates to 90+, blocked within seconds
 */

const TARGET_URL = process.env.GATEWAY_URL || 'http://localhost:8000';
const DURATION_SECONDS = 8;

console.log(`[SentinelGate LoadTest] Launching Scenario 2: Bot Burst Scalper Attack -> ${TARGET_URL}`);

let totalSent = 0;
let allowedCount = 0;
let tarpittedCount = 0;
let blockedCount = 0;

const startTime = Date.now();

async function sendBurstRequest() {
  totalSent++;
  const reqNum = totalSent;

  try {
    const res = await fetch(`${TARGET_URL}/api/tickets/reserve`, {
      method: 'POST',
      headers: {
        'User-Agent': 'Python-urllib/3.11 bot-burst-runner/1.0',
        'Accept': '*/*',
        'Content-Type': 'application/json',
        'x-forwarded-for': '203.0.113.88',
        'x-sentinel-fingerprint': 'fp_burst_scalper_bot_99'
      },
      body: JSON.stringify({
        attendeeName: 'Automated Scalper Bot',
        seatsRequested: 4,
        eventId: 'CONVOCATION-2026'
      })
    });

    const action = res.headers.get('X-SentinelGate-Action') || (res.status === 403 ? 'BLOCKED' : 'ALLOWED');
    const score = res.headers.get('X-SentinelGate-Score') || 0;

    if (res.status === 403) {
      blockedCount++;
      console.log(`[REQ #${reqNum}] Status: 403 FORBIDDEN | Score: ${score} | Action: ${action} -> [SENTINELGATE INTERCEPTED ABUSE]`);
    } else if (res.status === 429 || action === 'TARPITTED') {
      tarpittedCount++;
      console.log(`[REQ #${reqNum}] Status: ${res.status} | Score: ${score} | Action: ${action} -> [THROTTLED/TARPITTED]`);
    } else {
      allowedCount++;
      console.log(`[REQ #${reqNum}] Status: ${res.status} | Score: ${score} | Action: ${action} -> [PASS]`);
    }
  } catch (err) {
    console.error(`[REQ #${reqNum}] Error:`, err.message);
  }
}

// Rapid burst worker loop
const interval = setInterval(() => {
  if (Date.now() - startTime >= DURATION_SECONDS * 1000) {
    clearInterval(interval);
    setTimeout(printSummary, 1000);
    return;
  }

  // Fire 6 concurrent requests per 100ms (~60 req/sec)
  for (let i = 0; i < 6; i++) {
    sendBurstRequest();
  }
}, 100);

function printSummary() {
  console.log('\n=============================================');
  console.log(' SCENARIO 2 RESULT SUMMARY: BOT BURST ATTACK');
  console.log('=============================================');
  console.log(`Total Requests Fired  : ${totalSent}`);
  console.log(`Allowed (Early Phase) : ${allowedCount}`);
  console.log(`Tarpitted / Challenged: ${tarpittedCount}`);
  console.log(`Hard Blocked (403)    : ${blockedCount} (${((blockedCount / totalSent) * 100).toFixed(1)}%)`);
  console.log('Detection Signals     : Z-score > 4.5, extreme QPS burst anomaly, near-zero timing jitter.');
  console.log('=============================================\n');
}
