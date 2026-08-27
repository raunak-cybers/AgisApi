import crypto from 'crypto';

/**
 * Builds a deterministic device and session fingerprint from request attributes
 */
export function buildFingerprint(req, res, next) {
  const ipAddress = 
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.headers['x-real-ip'] ||
    req.socket.remoteAddress ||
    '127.0.0.1';

  const userAgent = req.headers['user-agent'] || 'unknown-ua';
  const acceptHeader = req.headers['accept'] || '*/*';
  const acceptLang = req.headers['accept-language'] || 'none';
  const acceptEncoding = req.headers['accept-encoding'] || 'none';
  const secChUa = req.headers['sec-ch-ua'] || 'none';
  const secChUaPlatform = req.headers['sec-ch-ua-platform'] || 'none';

  // Extract ordered list of header keys to build a header-order signature
  const rawHeaderKeys = Object.keys(req.headers || {}).sort().join('|');
  const headerSignature = crypto.createHash('sha256').update(rawHeaderKeys + '|' + userAgent).digest('hex').substring(0, 16);

  // Extract Auth / Session tokens if present
  const authHeader = req.headers['authorization'] || '';
  const apiKeyHeader = req.headers['x-api-key'] || '';
  const cookieHeader = req.headers['cookie'] || '';

  let token = null;
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  } else if (authHeader) {
    token = authHeader.trim();
  }

  const apiKey = apiKeyHeader || (authHeader.startsWith('ApiKey ') ? authHeader.substring(7) : null);

  // Allow simulator or custom header override for test suites
  const simulatedFp = req.headers['x-sentinel-fingerprint'];
  let fingerprintHash;

  if (simulatedFp) {
    fingerprintHash = String(simulatedFp);
  } else {
    // Generate deterministic hash combining client device characteristics
    // Note: To catch IP-hopping attacks, we build the core hardware fingerprint WITHOUT pinning to IP,
    // and track IP changes in the rotation detector!
    const rawFingerprintPayload = [
      userAgent,
      acceptHeader,
      acceptLang,
      acceptEncoding,
      secChUa,
      secChUaPlatform,
      headerSignature
    ].join('::');

    fingerprintHash = 'fp_' + crypto.createHash('sha256').update(rawFingerprintPayload).digest('hex').substring(0, 16);
  }

  req.sentinelFingerprint = {
    hash: fingerprintHash,
    headerSignature,
    ipAddress,
    userAgent,
    token,
    apiKey,
    rawHeaders: Object.keys(req.headers || {})
  };

  next();
}

export default buildFingerprint;
