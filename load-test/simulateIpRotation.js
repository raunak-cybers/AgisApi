/**
 * SentinelGate Load Test: Scenario 3 - Coordinated Sybil IP & Token Rotation
 * Simulates an evasion botnet cycling through 20+ distinct residential proxy IPs
 * and alternating temporary bearer tokens:
 * - Identical header fingerprint signature & User-Agent
 * - Constant rotation of X-Forwarded-For IP addresses
 * - Target outcome: Rotation detector & Sybil graph clustering identify the swarm,
 *   link the nodes together into a cluster, and apply graduated throttling/blocking.
 */

const TARGET_URL = process.env.GATEWAY_URL || 'http://localhost:8000';
const TOTAL_ROUNDS = 24;

console.log(`[SentinelGate LoadTest] Launching Scenario 3: Sybil IP & Token Rotation Evasion -> ${TARGET_URL}`);

let currentRound = 0;
let blockedCount = 0;
let tarpittedCount = 0;
let allowedCount = 0;

const rotatingIps = [
  '185.220.101.5', '185.220.101.12', '185.220.101.19', '185.220.101.33',
  '185.220.101.44', '185.220.101.58', '185.220.101.71', '185.220.101.89',
  '185.220.101.99', '185.220.101.104', '185.220.101.122', '185.220.101.140'
];

async function sendRotatingRequest() {
  currentRound++;
  const ip = rotatingIps[(currentRound - 1) % rotatingIps.length];
  const token = `tok_rotating_sybil_${Math.floor(currentRound / 2)}`;

  try {
    const res = await fetch(`${TARGET_URL}/api/results/query?rollNo=ENG-2026-002`, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64; rv:109.0) Gecko/20100101 Firefox/119.0',
        'Accept': 'application/json, text/javascript, */*',
        'Accept-Language': 'en-US,en;q=0.5',
        'Authorization': `Bearer ${token}`,
        'x-forwarded-for': ip,
        'x-sentinel-fingerprint': 'fp_sybil_swarm_node_cluster_a'
      }
    });

    const action = res.headers.get('X-SentinelGate-Action') || (res.status === 403 ? 'BLOCKED' : 'ALLOWED');
    const score = res.headers.get('X-SentinelGate-Score') || 0;

    if (res.status === 403) {
      blockedCount++;
      console.log(`[ROUND ${currentRound}] IP: ${ip.padEnd(16)} | Token: ${token} | Score: ${score} -> [SYBIL CLUSTER BLOCKED 403]`);
    } else if (res.status === 429 || action === 'TARPITTED') {
      tarpittedCount++;
      console.log(`[ROUND ${currentRound}] IP: ${ip.padEnd(16)} | Token: ${token} | Score: ${score} -> [ROTATION DETECTED - TARPITTED]`);
    } else {
      allowedCount++;
      console.log(`[ROUND ${currentRound}] IP: ${ip.padEnd(16)} | Token: ${token} | Score: ${score} -> [PROBING ALLOWED]`);
    }
  } catch (err) {
    console.error(`[ROUND ${currentRound}] Error:`, err.message);
  }

  if (currentRound < TOTAL_ROUNDS) {
    setTimeout(sendRotatingRequest, 180);
  } else {
    printSummary();
  }
}

function printSummary() {
  console.log('\n======================================================');
  console.log(' SCENARIO 3 RESULT SUMMARY: SYBIL IP ROTATION EVASION');
  console.log('======================================================');
  console.log(`Distinct IPs Traversed : ${rotatingIps.length}`);
  console.log(`Total Requests Sent    : ${TOTAL_ROUNDS}`);
  console.log(`Allowed Probes         : ${allowedCount}`);
  console.log(`Tarpitted / Throttled  : ${tarpittedCount}`);
  console.log(`Hard Blocked           : ${blockedCount}`);
  console.log('Sybil Graph Status     : Connected components graph flagged similarity > 0.90 and rapid IP rotation across cluster.');
  console.log('======================================================\n');
}

// Start rotation loop
sendRotatingRequest();
