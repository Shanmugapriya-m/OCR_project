import { useRef, useEffect } from 'react';

 function FormsList({
  forms,
  onDelete,
  search,
  onSearchChange,
  nameFilter,
  onNameFilterChange,
  docTypeFilter,
  onDocTypeFilterChange,
  page,
  totalPages,
  total,
  onPageChange
}) {
  const inputRef = useRef(null);
  const searchRef = useRef(null);
  const nameRef = useRef(null);
  
   useEffect(() => {
     if (inputRef.current === 'search') {
       searchRef.current?.focus();
     }
     if (inputRef.current === 'name') {
       nameRef.current?.focus();
     }
   }, [forms]);
  return (
    <div className="rounded-3xl bg-white p-5 shadow-soft md:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold text-teal-900">Submitted Forms</h2>
        <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-700">{total} Records</span>
      </div>
      <div className="mb-3 grid gap-2 md:grid-cols-3">
        <input
          ref={searchRef}
          className="input-ui"
          placeholder="Global search..."
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
            }
          }}
          onFocus={() => (inputRef.current = 'search')}
        />
        <div className="relative w-full flex items-center">
          {/* Icon Container */}
          {/* <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Filter
              size={16}
              className="text-teal-700"
            />
          </div> */}

          {/* Input Field */}
          <input
            ref={nameRef}
            type="text"
            className="input-ui w-full pl-10 pr-3 py-2.5 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
            placeholder="Filter by name..."
            value={nameFilter}
            onChange={(event) => onNameFilterChange(event.target.value)}
            onFocus={() => (inputRef.current = 'name')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
              }
            }}
          />
        </div>
        <select className="input-ui" value={docTypeFilter} onChange={(event) => onDocTypeFilterChange(event.target.value)}>
          <option value="">All Document Types</option>
          <option value="Aadhaar">Aadhaar</option>
          <option value="PAN">PAN</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-100">
        <table className="min-w-full bg-white text-sm">
          <thead className="bg-teal-50 text-slate-700">
            <tr>
              <th className="px-3 py-3 text-left font-semibold">ID</th>
              <th className="px-3 py-3 text-left font-semibold">Document Type</th>
              <th className="px-3 py-3 text-left font-semibold">Name</th>
              <th className="px-3 py-3 text-left font-semibold">Number</th>
              <th className="px-3 py-3 text-left font-semibold">DOB</th>
              <th className="px-3 py-3 text-left font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {forms.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-3 py-6 text-center text-slate-500">
                  No matching records found.
                </td>
              </tr>
            ) : (
              forms.map((form, index) => (
                <tr key={form.id} className={index % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                  <td className="px-3 py-3">{form.id}</td>
                  <td className="px-3 py-3">{form.documentType}</td>
                  <td className="px-3 py-3 font-medium">{form.name}</td>
                  <td className="px-3 py-3">{form.documentNumber}</td>
                  <td className="px-3 py-3">{form.dob}</td>
                  <td className="px-3 py-3">
                    <button
                      className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
                      onClick={() => onDelete(form.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          Page {page} of {totalPages}
        </p>
        <div className="flex items-center gap-2">
          <button
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page === 1}
          >
            Previous
          </button>
          <button
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

export default FormsList