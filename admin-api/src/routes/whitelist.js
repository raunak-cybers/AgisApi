import express from 'express';
import { WhitelistEntry } from '../../../detection-engine/src/models/WhitelistEntry.js';

const router = express.Router();

// GET /api/whitelist - list all whitelist entries
router.get('/', async (req, res) => {
  try {
    const list = await WhitelistEntry.getAll();
    return res.status(200).json({
      success: true,
      count: list.length,
      entries: list
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/whitelist - create new entry
router.post('/', async (req, res) => {
  try {
    const { type, value, description, created_by } = req.body || {};

    if (!type || !value) {
      return res.status(400).json({ error: 'Type and Value are required fields' });
    }

    if (!['api_key', 'ip_range', 'fingerprint'].includes(type)) {
      return res.status(400).json({ error: 'Type must be one of: api_key, ip_range, fingerprint' });
    }

    const created = await WhitelistEntry.create({
      type,
      value: String(value).trim(),
      description: description || 'Institutional Whitelist Entry',
      created_by: created_by || 'admin',
      is_active: true
    });

    return res.status(201).json({
      success: true,
      entry: created
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/whitelist/:id/toggle - toggle active/inactive
router.post('/:id/toggle', async (req, res) => {
  try {
    const toggled = await WhitelistEntry.toggle(req.params.id);
    if (!toggled) {
      return res.status(404).json({ error: 'Whitelist entry not found' });
    }
    return res.status(200).json({
      success: true,
      entry: toggled
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/whitelist/:id - delete entry
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await WhitelistEntry.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Whitelist entry not found' });
    }
    return res.status(200).json({
      success: true,
      message: 'Whitelist entry removed successfully'
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
