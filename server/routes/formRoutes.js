const express = require('express');
const multer = require('multer');
const {
  extractDocumentData,
  saveForm,
  getForms,
  deleteForm
} = require('../controllers/formController');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed.'));
    }
    return cb(null, true);
  }
});

router.post('/extract', upload.single('documentImage'), extractDocumentData);
router.post('/forms', saveForm);
router.get('/forms', getForms);
router.delete('/forms/:id', deleteForm);

module.exports = router;
