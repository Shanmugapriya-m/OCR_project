# OCR_project
Aadhaar &amp; PAN Auto-Fill Workspace using OCR to extract document details, auto-fill forms, and manage submissions with search, filters, and pagination.


## OCR Document Auto-Fill App

Full-stack app with:
- React frontend for document type selection, upload, editable auto-filled form, list/delete records.
- Express backend with OCR extraction and SQLite persistence.

## Tech
- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- OCR: Tesseract.js
- DB: SQLite

## Run
```bash
npm install
npm run install:all
npm run dev
```

- Frontend runs on `http://localhost:5173`
- Backend runs on `http://localhost:8000`

## API
- `POST /api/extract` multipart form-data: `documentImage`, `documentType` (`Aadhaar` or `PAN`)
- `POST /api/forms`
- `GET /api/forms?search=&page=1&limit=5`
- `DELETE /api/forms/:id`
