import express from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { authGuard } from '../middleware/authGuard.js';

const router = express.Router();

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};

  // Verify against configured admin credentials
  if (username === config.adminUsername && password === config.adminPassword) {
    const token = jwt.sign(
      {
        sub: 'usr_admin_01',
        username: config.adminUsername,
        role: 'superadmin'
      },
      config.jwtSecret,
      { expiresIn: '24h' }
    );

    return res.status(200).json({
      success: true,
      token,
      user: {
        id: 'usr_admin_01',
        username: config.adminUsername,
        role: 'superadmin',
        portal: 'SentinelGate Institutional Defense Center'
      }
    });
  }

  return res.status(401).json({
    success: false,
    error: 'Invalid Credentials',
    message: 'Username or password incorrect'
  });
});

// GET /api/auth/me
router.get('/me', authGuard, (req, res) => {
  return res.status(200).json({
    authenticated: true,
    user: req.user
  });
});

export default router;
