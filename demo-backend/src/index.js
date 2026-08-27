import express from 'express';
import dotenv from 'dotenv';
import resultsRouter from './routes/results.js';
import ticketsRouter from './routes/tickets.js';

dotenv.config();

const app = express();
const PORT = process.env.DEMO_BACKEND_PORT || 8003;

app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'demo-backend', uptime: process.uptime() });
});

// Mount Institutional Target Endpoints
app.use('/api/results', resultsRouter);
app.use('/api/tickets', ticketsRouter);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Demo Backend] Institutional Mock Service running on port ${PORT}`);
});

export default app;
