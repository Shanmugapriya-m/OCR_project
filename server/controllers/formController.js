const Tesseract = require('tesseract.js');
const sharp = require('sharp');
const db = require('../db/sqlite');

const extractField = (text, regex) => {
  const match = text.match(regex);
  return match ? match[0].trim() : '';
};

const normalizeWhitespace = (text) => text.replace(/\s+/g, ' ').trim();
const cleanLine = (line) => normalizeWhitespace(line.replace(/[^A-Za-z\s./-]/g, ' '));
const nameNoiseRegex = /government|india|income|tax|department|permanent|account|father|birth|dob|card|application|digitally|signed|female|male|address|aadhaar|uidai|mobile|enrol|enrollment|vid/i;

const isLikelyPersonName = (line, allowSingleToken = false) => {
  if (!line || nameNoiseRegex.test(line)) {
    return false;
  }

  if (/\d/.test(line)) {
    return false;
  }

  const tokens = line.split(' ').filter(Boolean);
  if (!allowSingleToken && tokens.length < 2) {
    return false;
  }

  if (tokens.some((token) => token.length < 2)) {
    return false;
  }

  return line.replace(/[^A-Za-z]/g, '').length >= 4;
};

const normalizeAadhaar = (value) => {
  const digits = value.replace(/\D/g, '');
  if (digits.length !== 12) {
    return '';
  }
  return digits.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');
};

const extractAadhaarNumber = (text) => {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    const match = line.match(/(?:\d{4}[ -]?){2}\d{4}/);
    if (match) {
      const normalized = normalizeAadhaar(match[0]);
      if (normalized) {
        return normalized;
      }
    }
  }

  return '';
};

const extractName = (text) => {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const candidates = lines
    .map((line) => cleanLine(line))
    .filter((line) => isLikelyPersonName(line))
    .sort((a, b) => b.length - a.length);

  return candidates[0] || '';
};

const extractPanName = (text) => {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const candidates = [];

  const addCandidate = (value) => {
    const normalized = cleanLine(value);
    if (!normalized) {
      return;
    }
    if (!isLikelyPersonName(normalized, true)) {
      return;
    }
    candidates.push(normalized);
  };

  const nameLabelIndex = lines.findIndex((line) => /\bname\b/i.test(line));
  if (nameLabelIndex >= 0) {
    for (let i = nameLabelIndex + 1; i <= nameLabelIndex + 3 && i < lines.length; i += 1) {
      if (/father|dob|birth/i.test(lines[i])) {
        break;
      }
      addCandidate(lines[i]);
    }
  }

  for (let i = 0; i < lines.length - 1; i += 1) {
    if (/\bname\b/i.test(lines[i]) && /\bfather'?s?\s+name\b/i.test(lines[i + 1])) {
      addCandidate(lines[i - 1] || '');
    }
  }

  lines.forEach((line) => addCandidate(line));

  const ranked = candidates
    .map((candidate) => {
      const lettersOnly = candidate.replace(/[^A-Za-z]/g, '');
      const tokens = candidate.split(' ').filter(Boolean);
      let score = 0;

      if (candidate === candidate.toUpperCase()) {
        score += 4;
      }
      if (tokens.length === 1) {
        score += 2;
      }
      if (/^[A-Z][A-Za-z]+(?:\s[A-Z][A-Za-z]+)*$/.test(candidate)) {
        score += 3;
      }
      if (/^(OH|AH|HA|OA)$/i.test(lettersOnly)) {
        score -= 8;
      }

      score += Math.min(lettersOnly.length, 12);
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score);

  return ranked[0]?.candidate || '';
};

const extractAadhaarName = (text) => {
  const lines = text.split(/\r?\n/).map((line) => cleanLine(line)).filter(Boolean);

  const genderIndex = lines.findIndex((line) => /\bmale\b|\bfemale\b/i.test(line));
  if (genderIndex > 0) {
    const possibleName = lines[genderIndex - 1];
    if (isLikelyPersonName(possibleName)) {
      return possibleName;
    }
  }

  const dobIndex = lines.findIndex((line) => /\b\d{2}[/-]\d{2}[/-]\d{4}\b|\/dob/i.test(line));
  if (dobIndex > 0) {
    const possibleName = lines[dobIndex - 1];
    if (isLikelyPersonName(possibleName)) {
      return possibleName;
    }
  }

  return extractName(text);
};

const preprocessImage = async (buffer) => {
  return sharp(buffer)
    .rotate()
    .resize({ width: 1800, withoutEnlargement: true })
    .grayscale()
    .normalize()
    .sharpen()
    .toBuffer();
};

const runOcr = async (buffer) => {
  const {
    data: { text }
  } = await Tesseract.recognize(buffer, 'eng', {
    tessedit_pageseg_mode: 6,
    preserve_interword_spaces: '1'
  });

  return text;
};

const parseAadhaar = (text) => {
  const aadhaar = extractAadhaarNumber(text);
  const dob = extractField(text, /\b\d{2}[/-]\d{2}[/-]\d{4}\b/);

  let address = '';
  const addressStart = text.match(/address[:\s-]*/i);
  if (addressStart) {
    address = text.slice(addressStart.index + addressStart[0].length).split(/\r?\n/).slice(0, 3).join(', ').trim();
  }

  return {
    name: extractAadhaarName(text),
    aadhaarNumber: aadhaar,
    dob,
    address: normalizeWhitespace(address)
  };
};

const parsePan = (text) => ({
  name: extractPanName(text),
  panNumber: normalizeWhitespace(extractField(text.toUpperCase(), /\b[A-Z]{5}\s?[0-9]{4}\s?[A-Z]\b/)).replace(/\s/g, ''),
  dob: extractField(text, /\b\d{2}[/-]\d{2}[/-]\d{4}\b/)
});

exports.extractDocumentData = async (req, res) => {
  try {
    const { documentType } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: 'Image file is required.' });
    }

    if (!documentType || !['Aadhaar', 'PAN'].includes(documentType)) {
      return res.status(400).json({ error: 'Valid document type is required.' });
    }

    const processedBuffer = await preprocessImage(req.file.buffer);
    const processedText = await runOcr(processedBuffer);
    const rawText = await runOcr(req.file.buffer);
    const mergedText = `${processedText}\n${rawText}`;

    const extractedData = documentType === 'Aadhaar' ? parseAadhaar(mergedText) : parsePan(mergedText);

    return res.json({ extractedData, rawText: mergedText });
  } catch (error) {
    return res.status(500).json({ error: 'OCR extraction failed.', details: error.message });
  }
};

exports.saveForm = (req, res) => {
  const { documentType, name, documentNumber, dob, address = '' } = req.body;

  if (!documentType || !name || !documentNumber || !dob) {
    return res.status(400).json({ error: 'documentType, name, documentNumber, and dob are required.' });
  }

  const aadhaarNumberRegex = /^\d{4}\s?\d{4}\s?\d{4}$/;
  const panNumberRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

  if (documentType === 'Aadhaar' && !aadhaarNumberRegex.test(documentNumber)) {
    return res.status(400).json({ error: 'Invalid Aadhaar number format.' });
  }

  if (documentType === 'PAN' && !panNumberRegex.test(documentNumber)) {
    return res.status(400).json({ error: 'Invalid PAN format.' });
  }

  const query = `
    INSERT INTO forms (documentType, name, documentNumber, dob, address)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.run(query, [documentType, name, documentNumber, dob, address], function onInsert(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to save form.', details: err.message });
    }

    return res.status(201).json({
      id: this.lastID,
      documentType,
      name,
      documentNumber,
      dob,
      address
    });
  });
};

exports.getForms = (req, res) => {
  const search = (req.query.search || '').trim();
  const name = (req.query.name || '').trim();
  const documentType = (req.query.documentType || '').trim();
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 5));
  const offset = (page - 1) * limit;

  const whereParts = [];
  const whereParams = [];

  if (search) {
    whereParts.push('(LOWER(documentType) LIKE ? OR LOWER(name) LIKE ? OR LOWER(documentNumber) LIKE ? OR LOWER(dob) LIKE ? OR CAST(id AS TEXT) LIKE ?)');
    const searchParam = `%${search.toLowerCase()}%`;
    whereParams.push(searchParam, searchParam, searchParam, searchParam, searchParam);
  }

  if (name) {
    whereParts.push('LOWER(name) LIKE ?');
    whereParams.push(`%${name.toLowerCase()}%`);
  }

  if (documentType) {
    whereParts.push('LOWER(documentType) = ?');
    whereParams.push(documentType.toLowerCase());
  }

  const whereClause = whereParts.length > 0 ? `WHERE ${whereParts.join(' AND ')}` : '';

  const countQuery = `SELECT COUNT(*) as total FROM forms ${whereClause}`;
  const rowsQuery = `SELECT * FROM forms ${whereClause} ORDER BY id DESC LIMIT ? OFFSET ?`;

  db.get(countQuery, whereParams, (countErr, countRow) => {
    if (countErr) {
      return res.status(500).json({ error: 'Failed to fetch forms count.', details: countErr.message });
    }

    db.all(rowsQuery, [...whereParams, limit, offset], (rowsErr, rows) => {
      if (rowsErr) {
        return res.status(500).json({ error: 'Failed to fetch forms.', details: rowsErr.message });
      }

      const total = countRow?.total || 0;
      const totalPages = Math.max(1, Math.ceil(total / limit));

      return res.json({
        data: rows,
        pagination: {
          search,
          name,
          documentType,
          page,
          limit,
          total,
          totalPages
        }
      });
    });
  });
};

exports.deleteForm = (req, res) => {
  db.run('DELETE FROM forms WHERE id = ?', [req.params.id], function onDelete(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to delete form.', details: err.message });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: 'Form not found.' });
    }

    return res.json({ message: 'Form deleted successfully.' });
  });
};
