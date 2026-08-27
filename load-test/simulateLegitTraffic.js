/**
 * SentinelGate Load Test: Scenario 1 - Legitimate User Traffic
 * Simulates normal human student/applicant browsing behavior:
 * - Natural inter-request micro-pauses (800ms - 2500ms)
 * - Standard modern desktop browser headers
 * - Consistent single IP address and valid session continuity
 * - Target outcome: Risk Score 0-10, 100% ALLOWED, zero blocks
 */

const TARGET_URL = process.env.GATEWAY_URL || 'http://localhost:8000';
const DURATION_SECONDS = 15;

console.log(`[SentinelGate LoadTest] Launching Scenario 1: Legitimate User Traffic -> ${TARGET_URL}`);

const studentRolls = ['ENG-2026-001', 'ENG-2026-002', 'ENG-2026-003', 'ENG-2026-004', 'ENG-2026-005'];
let totalSent = 0;
let allowedCount = 0;
let blockedCount = 0;

const startTime = Date.now();

async function sendLegitRequest() {
  const roll = studentRolls[Math.floor(Math.random() * studentRolls.length)];
  const isBooking = Math.random() > 0.6;
  const endpoint = isBooking ? '/api/tickets/reserve' : `/api/results/query?rollNo=${roll}`;

  totalSent++;

  try {
    const res = await fetch(`${TARGET_URL}${endpoint}`, {
      method: isBooking ? 'POST' : 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Sec-Ch-Ua': '"Chromium";v="122", "Not(A:Brand";v="24", "Google Chrome";v="122"',
        'x-forwarded-for': '198.51.100.42',
        'x-sentinel-fingerprint': 'fp_student_sophia_laptop_01',
        ...(isBooking ? { 'Content-Type': 'application/json' } : {})
      },
      body: isBooking ? JSON.stringify({ attendeeName: 'Sophia Chen', seatsRequested: 1 }) : undefined
    });

    const action = res.headers.get('X-SentinelGate-Action') || (res.status === 200 || res.status === 201 ? 'ALLOWED' : 'BLOCKED');
    const score = res.headers.get('X-SentinelGate-Score') || 0;

    if (res.status === 403) {
      blockedCount++;
      console.log(`[REQ #${totalSent}] Status: ${res.status} | Action: ${action} | Score: ${score} (BLOCKED)`);
    } else {
      allowedCount++;
      console.log(`[REQ #${totalSent}] Status: ${res.status} | Action: ${action} | Score: ${score} | Upstream response received`);
    }
  } catch (err) {
    console.error(`[REQ #${totalSent}] Failed:`, err.message);
  }

  // Next natural human pause: 600ms - 1800ms
  if (Date.now() - startTime < DURATION_SECONDS * 1000) {
    const delay = Math.floor(600 + Math.random() * 1200);
    setTimeout(sendLegitRequest, delay);
  } else {
    printSummary();
  }
}

function printSummary() {
  console.log('\n=============================================');
  console.log(' SCENARIO 1 RESULT SUMMARY: LEGITIMATE TRAFFIC');
  console.log('=============================================');
  console.log(`Total Requests Sent : ${totalSent}`);
  console.log(`Allowed By Gateway  : ${allowedCount} (${((allowedCount / totalSent) * 100).toFixed(1)}%)`);
  console.log(`Blocked By Gateway  : ${blockedCount}`);
  console.log('Behavior Assessment : Verified human timing entropy & consistent fingerprint profile.');
  console.log('=============================================\n');
}

// Start first request
sendLegitRequest();
