import express from 'express';

const router = express.Router();

// Mock Institutional Results Database
const STUDENT_RECORDS = [
  { rollNo: 'ENG-2026-001', name: 'Sophia Chen', gpa: 3.94, status: 'Graduated With Honors', department: 'Computer Science' },
  { rollNo: 'ENG-2026-002', name: 'Marcus Vance', gpa: 3.78, status: 'Passed', department: 'Electrical Engineering' },
  { rollNo: 'ENG-2026-003', name: 'Aisha Patel', gpa: 4.00, status: 'Valedictorian', department: 'Bioinformatics' },
  { rollNo: 'ENG-2026-004', name: 'Liam O’Connor', gpa: 3.65, status: 'Passed', department: 'Mechanical Engineering' },
  { rollNo: 'ENG-2026-005', name: 'Elena Rostova', gpa: 3.88, status: 'Dean’s List', department: 'Mathematics' }
];

// GET /api/results/query?rollNo=...
router.get('/query', (req, res) => {
  const { rollNo } = req.query;
  
  if (!rollNo) {
    return res.status(200).json({
      success: true,
      message: 'Institutional Result Portal - Active',
      availableRecords: STUDENT_RECORDS.length,
      sampleQuery: '/api/results/query?rollNo=ENG-2026-001'
    });
  }

  const record = STUDENT_RECORDS.find(r => r.rollNo.toLowerCase() === String(rollNo).toLowerCase());

  if (!record) {
    return res.status(404).json({
      success: false,
      error: 'Record not found for given Roll Number',
      rollNo
    });
  }

  return res.status(200).json({
    success: true,
    data: record,
    servedAt: new Date().toISOString(),
    sourceNode: 'inst-db-node-04'
  });
});

export default router;
