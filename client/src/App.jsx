import { useEffect, useState } from 'react';
import { Toaster, toast } from 'react-hot-toast';
import DocumentForm from './components/DocumentForm';
import FormsList from './components/FormsList';
import { deleteForm, getForms } from './services/api';

export default function App() {
  const [formsList, setFormsList] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState('');
  const [search, setSearch] = useState('');
  const [nameFilter, setNameFilter] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 5 });
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [debouncedName, setDebouncedName] = useState(nameFilter);

  const fetchForms = async ({ pageNo = page, searchTerm = search, nameTerm = nameFilter, documentTypeTerm = docTypeFilter } = {}) => {
    setLoadingList(true);
    setListError('');

    try {
      const response = await getForms({
        search: searchTerm,
        name: nameTerm,
        documentType: documentTypeTerm,
        page: pageNo,
        limit: pagination.limit || 5
      });
      setFormsList(response.data || []);
      setPagination(response.pagination || { page: 1, totalPages: 1, total: 0, limit: 5 });
    } catch (error) {
      setListError(error.response?.data?.error || 'Failed to load forms.');
    } finally {
      setLoadingList(false);
    }
  };
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 1000); 

    return () => {
      clearTimeout(handler); 
    };
  }, [search]);

  useEffect(() => {
  const timer = setTimeout(() => {
    setDebouncedName(nameFilter);
  }, 500);

  return () => clearTimeout(timer);
}, [nameFilter]);

  useEffect(() => {
    fetchForms({
      pageNo: page,
      searchTerm: debouncedSearch,
      nameTerm: debouncedName,
      documentTypeTerm: docTypeFilter
    });
  }, [page, debouncedSearch, debouncedName, docTypeFilter]);

  const onDelete = async (id) => {
    try {
      await deleteForm(id);
      toast.success('Form deleted successfully!');
      fetchForms({ pageNo: page, searchTerm: search, nameTerm: nameFilter, documentTypeTerm: docTypeFilter });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to delete form.');
    }
  };

  return (
    <main className="gradient-shell min-h-screen p-4 md:p-8">
      <Toaster
        position="top-right"
        toastOptions={{
          style: { borderRadius: '12px', fontSize: '14px' }
        }}
      />
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="rounded-3xl bg-brand-teal p-6 text-white shadow-soft md:p-8">
          <p className="mb-2 inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold tracking-wider">OCR Dashboard</p>
          <h1 className="text-2xl font-bold md:text-4xl">Aadhaar & PAN Auto-Fill Workspace</h1>
          <p className="mt-2 max-w-2xl text-sm text-teal-50 md:text-base">
            Upload a document image, extract details automatically, review editable fields, then save to SQLite.
          </p>
        </section>

        <div className="grid gap-6 lg:grid-cols-[360px,1fr] items-start">
          <DocumentForm
            onFormSubmitted={() => {
              setSearch('');
              setNameFilter('');
              setDocTypeFilter('');
              setPage(1);
              fetchForms({ pageNo: 1, searchTerm: '', nameTerm: '', documentTypeTerm: '' });
            }}
          />
          <div className="space-y-3">
            {loadingList ? (
              <div className="rounded-2xl bg-white p-6 shadow-soft">
                <p className="text-sm text-teal-700">Loading forms...</p>
              </div>
            ) : (
              <FormsList
                forms={formsList}
                onDelete={onDelete}
                search={search}
                onSearchChange={(value) => {
                  setSearch(value);
                  setPage(1);
                }}
                nameFilter={nameFilter}
                onNameFilterChange={(value) => {
                  setNameFilter(value);
                  setPage(1);
                }}
                docTypeFilter={docTypeFilter}
                onDocTypeFilterChange={(value) => {
                  setDocTypeFilter(value);
                  setPage(1);
                }}
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                onPageChange={setPage}
                setDebouncedSearch={setDebouncedSearch}
              />
            )}
            {listError && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{listError}</p>}
          </div>
        </div>
      </div>
    </main>
  );
}
