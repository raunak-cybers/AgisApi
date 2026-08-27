import express from 'express';
import { Incident } from '../../../detection-engine/src/models/Incident.js';

const router = express.Router();

// GET /api/incidents - query incident history
router.get('/', async (req, res) => {
  try {
    const { limit = 50, action } = req.query;
    const incidents = await Incident.getRecent(Number(limit) || 50, action || null);

    return res.status(200).json({
      success: true,
      count: incidents.length,
      incidents
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
