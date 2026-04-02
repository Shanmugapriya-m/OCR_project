import { useMemo, useState, useRef } from 'react';
import { toast } from 'react-hot-toast';
import { extractData, saveForm } from '../services/api';

const initialForm = {
  name: '',
  documentNumber: '',
  dob: '',
  address: ''
};

export default function DocumentForm({ onFormSubmitted }) {
  const [documentType, setDocumentType] = useState('');
  const [formData, setFormData] = useState(initialForm);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const numberLabel = useMemo(
    () => (documentType === 'Aadhaar' ? 'Aadhaar Number' : documentType === 'PAN' ? 'PAN Number' : 'Document Number'),
    [documentType]
  );

  const resetForm = () => {
    setDocumentType('');
    setFormData(initialForm);
    setFile(null);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const onDocumentTypeChange = (event) => {
    setDocumentType(event.target.value);
    setFormData(initialForm);
    setError('');
  };

  const onUpload = async (event) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) {
      return;
    }

    if (!selectedFile.type.startsWith('image/')) {
      setError('Please upload a valid image file (.jpg, .jpeg, .png).');
      return;
    }

    if (!documentType) {
      setError('Please select document type before uploading.');
      return;
    }

    setFile(selectedFile);
    setLoading(true);
    setError('');

    try {
      const extractedData = await extractData(selectedFile, documentType);
      setFormData((prev) => ({
        ...prev,
        name: extractedData.name || '',
        documentNumber: extractedData.aadhaarNumber || extractedData.panNumber || '',
        dob: extractedData.dob || '',
        address: extractedData.address || ''
      }));
    } catch (uploadError) {
      setError(uploadError.response?.data?.error || 'OCR extraction failed. Please try another image.');
    } finally {
      setLoading(false);
    }
  };

  const onFieldChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    if (!documentType || !formData.name || !formData.documentNumber || !formData.dob) {
      return 'Please fill all required fields.';
    }

    const aadhaarRegex = /^\d{4}\s?\d{4}\s?\d{4}$/;
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

    if (documentType === 'Aadhaar' && !aadhaarRegex.test(formData.documentNumber)) {
      return 'Aadhaar number must be 12 digits.';
    }

    if (documentType === 'PAN' && !panRegex.test(formData.documentNumber)) {
      return 'PAN format must match ABCDE1234F.';
    }

    return '';
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const validationError = validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      await saveForm({ documentType, ...formData });
      toast.success('Form submitted successfully!');
      resetForm();
      onFormSubmitted();
    } catch (submitError) {
      const message = submitError.response?.data?.error || 'Failed to submit form.';
      setError(message);
      toast.error(message);
    }
  };

  return (
    <form className="rounded-3xl bg-white p-5 shadow-soft md:p-6" onSubmit={onSubmit}>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-bold text-teal-900">Upload Document</h2>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">Auto OCR</span>
      </div>

      <div className="space-y-4">
        <label className="block text-sm font-semibold text-slate-700">
          Document Type
          <select className="input-ui" value={documentType} onChange={onDocumentTypeChange} required>
            <option value="">Select</option>
            <option value="Aadhaar">Aadhaar</option>
            <option value="PAN">PAN</option>
          </select>
        </label>

        <label className={`block text-sm font-semibold ${!documentType ? 'text-slate-400' : 'text-slate-700'}`}>
          Upload Image
          <input ref={fileInputRef} className={`input-ui mt-1 block w-full ${!documentType
              ? 'opacity-50 cursor-not-allowed pointer-events-none bg-slate-100'
              : 'cursor-pointer'
            }`} type="file" accept="image/png,image/jpeg,image/jpg" onChange={onUpload} disabled={!documentType} />
          {!documentType && (
            <span className="text-[10px] font-normal text-amber-600 block mt-1">
              * Please select a document type first
            </span>
          )}
        </label>

        {loading && (
          <div className="rounded-xl bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-700">Extracting OCR data...</div>
        )}

        {documentType && (
          <>
            <label className="block text-sm font-semibold text-slate-700">
              Name *
              <input className="input-ui" name="name" value={formData.name} onChange={onFieldChange} required />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              {numberLabel} *
              <input className="input-ui" name="documentNumber" value={formData.documentNumber} onChange={onFieldChange} required />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              DOB *
              <input className="input-ui" name="dob" value={formData.dob} onChange={onFieldChange} placeholder="DD/MM/YYYY" required />
            </label>

            {documentType === 'Aadhaar' && (
              <label className="block text-sm font-semibold text-slate-700">
                Address
                <textarea className="input-ui" name="address" value={formData.address} onChange={onFieldChange} rows={3} />
              </label>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              <button type="submit" className="rounded-xl bg-brand-teal px-4 py-2 text-sm font-semibold text-white hover:bg-brand-tealDark">
                Submit
              </button>
              <button
                type="button"
                className="rounded-xl bg-brand-gold px-4 py-2 text-sm font-semibold text-slate-800 hover:brightness-95"
                onClick={resetForm}
              >
                Create New Form
              </button>
            </div>
          </>
        )}

        {file && <small className="text-xs text-slate-500">Selected file: {file.name}</small>}
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{error}</p>}
      </div>
    </form>
  );
}
