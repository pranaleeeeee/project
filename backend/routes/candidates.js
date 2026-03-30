const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');

const {
  submitCandidate,
  getAllCandidates,
  getCandidateById,
  deleteCandidate,
  filterCandidates
} = require('../controllers/candidateController');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads'),
  filename: (req, file, cb) =>
    cb(null, `${Date.now()}_${file.originalname}`)
});

const upload = multer({ storage });

router.post('/submit', upload.single('resume'), submitCandidate);

const { exportCandidates } = require('../controllers/candidateController');
router.get('/', getAllCandidates);

router.get('/export', exportCandidates);
router.get('/:id', getCandidateById);

router.delete('/:id', deleteCandidate);

router.post('/filter', filterCandidates);



module.exports = router;
