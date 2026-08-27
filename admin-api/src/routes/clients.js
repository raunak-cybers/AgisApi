import express from 'express';
import { ClientProfile } from '../../../detection-engine/src/models/ClientProfile.js';
import { authGuard } from '../middleware/authGuard.js';

const router = express.Router();

// GET /api/clients - list clients with filtering and search
router.get('/', async (req, res) => {
  try {
    const { status, search, limit = 100 } = req.query;
    let clients = await ClientProfile.getAll(Number(limit) || 100);

    if (status && status !== 'all') {
      clients = clients.filter(c => c.status === status);
    }

    if (search) {
      const q = String(search).toLowerCase();
      clients = clients.filter(c => 
        c.id.toLowerCase().includes(q) ||
        c.fingerprint_hash.toLowerCase().includes(q) ||
        c.ip_address.toLowerCase().includes(q) ||
        (c.cluster_id && c.cluster_id.toLowerCase().includes(q))
      );
    }

    return res.status(200).json({
      success: true,
      count: clients.length,
      clients
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/clients/:id - client inspector trace
router.get('/:id', async (req, res) => {
  try {
    const client = await ClientProfile.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ error: 'Client profile not found' });
    }

    return res.status(200).json({
      success: true,
      client
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/clients/:id/block - manually block client
router.post('/:id/block', async (req, res) => {
  try {
    const client = await ClientProfile.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ error: 'Client profile not found' });
    }

    client.status = 'blocked';
    client.risk_score = 100;
    if (!client.flag_reasons.includes('Manually blocked by Security Administrator')) {
      client.flag_reasons.unshift('Manually blocked by Security Administrator');
    }
    await client.save();

    return res.status(200).json({
      success: true,
      message: 'Client manually blocked',
      client
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/clients/:id/unblock - unblock/reset client
router.post('/:id/unblock', async (req, res) => {
  try {
    const client = await ClientProfile.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ error: 'Client profile not found' });
    }

    client.status = 'monitored';
    client.risk_score = 10;
    client.flag_reasons = [];
    await client.save();

    return res.status(200).json({
      success: true,
      message: 'Client reset to monitored status',
      client
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
