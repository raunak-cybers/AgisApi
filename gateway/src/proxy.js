import { createProxyMiddleware } from 'http-proxy-middleware';
import { config } from './config.js';

/**
 * Creates reverse proxy middleware forwarding verified traffic to protected backend
 */
export function createGatewayProxy() {
  return createProxyMiddleware({
    target: config.targetUrl,
    changeOrigin: true,
    ws: false,
    pathRewrite: {
      '^/gateway': '' // strip /gateway prefix if used
    },
    on: {
      proxyReq: (proxyReq, req, res) => {
        // Forward enriched SentinelGate headers to upstream backend
        if (req.sentinelFingerprint) {
          proxyReq.setHeader('X-Sentinel-Fingerprint', req.sentinelFingerprint.hash);
          proxyReq.setHeader('X-Sentinel-Risk-Score', req.sentinelEvaluation?.riskScore ?? 0);
          proxyReq.setHeader('X-Sentinel-Client-Ip', req.sentinelFingerprint.ipAddress);
        }
      },
      error: (err, req, res) => {
        console.error('[Gateway Proxy] Upstream proxy error:', err.message);
        if (!res.headersSent) {
          res.status(502).json({
            error: 'Bad Gateway',
            message: 'SentinelGate could not forward request to target institutional backend.',
            upstream: config.targetUrl
          });
        }
      }
    }
  });
}

export default createGatewayProxy;
