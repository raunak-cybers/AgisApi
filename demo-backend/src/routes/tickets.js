import express from 'express';

const router = express.Router();

let remainingSeats = 120;
const reservations = [];

// POST /api/tickets/reserve
router.post('/reserve', (req, res) => {
  const { eventId = 'CONVOCATION-2026', seatsRequested = 1, attendeeName = 'Anonymous Attendee' } = req.body || {};

  const count = Math.max(1, Math.min(Number(seatsRequested) || 1, 4));

  if (remainingSeats < count) {
    return res.status(409).json({
      success: false,
      error: 'Sold Out / Insufficient seats available',
      remainingSeats
    });
  }

  remainingSeats -= count;
  const bookingRef = `TKT-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

  const reservation = {
    bookingRef,
    eventId,
    attendeeName,
    seats: count,
    timestamp: new Date().toISOString()
  };

  reservations.push(reservation);

  return res.status(201).json({
    success: true,
    message: 'Institutional Ticket Reservation Confirmed',
    booking: reservation,
    seatsRemaining: remainingSeats
  });
});

// GET /api/tickets/availability
router.get('/availability', (req, res) => {
  return res.status(200).json({
    success: true,
    eventId: 'CONVOCATION-2026',
    remainingSeats,
    totalBookings: reservations.length
  });
});

export default router;
