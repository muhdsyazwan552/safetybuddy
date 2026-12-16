import React, { useState, useEffect } from 'react';
import PhoneInput from '@/Components/PhoneInput';
import { Head, useForm, usePage, Link, router } from '@inertiajs/react';
import AppLayout from '@/Pages/Admin/Company/Safety/Layout';
import { showAlert } from '@/Helpers/alert';
import ShareSubconLink from '@/Components/shared/ShareSubconLink';
import { phoneMatches } from '@/Helpers/phone';

const ExecutorManagement = ({ title }) => {
  const { companies = [], flash, executorSeats, auth } = usePage().props;
  const quotaReached = executorSeats?.limit !== null && executorSeats?.limit !== undefined && executorSeats.used >= executorSeats.limit;
  const quotaConfigured = executorSeats?.limit != null;
  const quotaRemaining = quotaConfigured ? Math.max(0, executorSeats.limit - executorSeats.used) : 0;
  const quotaPercent = quotaConfigured && executorSeats.limit > 0 ? Math.min(100, (executorSeats.used / executorSeats.limit) * 100) : 0;

  // State for UI controls
  const [searchTerm, setSearchTerm] = useState('');
  const [entriesToShow, setEntriesToShow] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [showAddExecutorModal, setShowAddExecutorModal] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [shareCompany, setShareCompany] = useState(null);

  // Show flash messages
  useEffect(() => {
    if (flash?.success) {
      showAlert.success(flash.success);
    }
    if (flash?.error) {
      showAlert.error(flash.error);
    }
  }, [flash]);

  // Form handling
  const { data, setData, post, put, processing, reset, errors, clearErrors } = useForm({
    name: '',
    email: '',
    contact: '',
    address: ''
  });

  const closeModal = () => {
    setShowAddExecutorModal(false);
    setEditingCompany(null);
    reset();
    clearErrors();
  };

  const handleEdit = (company) => {
    clearErrors();
    setEditingCompany(company);
    setData({
      name: company.name || '',
      email: company.email || '',
      contact: company.contact || '',
      address: company.address || '',
    });
    setShowAddExecutorModal(true);
  };

  // Filter companies based on search
  const filteredCompanies = companies.filter(company => {
    const search = searchTerm.toLowerCase();
    return (
      company.name?.toLowerCase().includes(search) ||
      company.code?.toLowerCase().includes(search) ||
      company.email?.toLowerCase().includes(search) ||
      company.contact?.toLowerCase().includes(search) ||
      phoneMatches(company.contact, search)
    );
  });

  // Pagination
  const totalPages = Math.ceil(filteredCompanies.length / entriesToShow);
  const startIndex = (currentPage - 1) * entriesToShow;
  const paginatedCompanies = filteredCompanies.slice(startIndex, startIndex + entriesToShow);

  // Handle adding new executor
  const handleSaveExecutor = (event) => {
    event.preventDefault();
    const save = editingCompany ? put : post;
    const url = editingCompany
      ? route('admin.company.update', editingCompany.id)
      : route('admin.company.store');
    save(url, {
      onSuccess: () => {
        closeModal();
      },
      onError: (errors) => {
        showAlert.error(Object.values(errors).join('\n') || 'Could not save contractor company.');
      },
      preserveScroll: true
    });
  };

  // Handle delete company
  const handleDelete = async (id, name) => {
    const confirmed = await showAlert.confirmDelete(
      `Are you sure you want to delete "${name}"?`,
      'Confirm Deletion'
    );

    if (confirmed) {
      router.delete(route('admin.company.destroy', id), {
        preserveScroll: true,
        onSuccess: () => {
          showAlert.success('Company deleted successfully!');
        },
        onError: (errors) => {
          showAlert.error(Object.values(errors).join('\n') || 'Failed to delete company');
        }
      });
    }
  };

  const getCompanyInitials = (companyName) => {
    if (!companyName) return '??';
    const words = companyName.trim().split(/\s+/);
    const firstTwoWords = words.slice(0, 2);
    const initials = firstTwoWords
      .map(word => word.charAt(0).toUpperCase())
      .join('');
    return initials;
  };

  return (
    <AppLayout>
      <Head title={title} />

      <div className="p-6">
        <div className="flex justify-between items-center mb-5 gap-4">
          <h1 className="text-2xl font-bold text-gray-800">Contractor Companies</h1>
          <button
            onClick={() => setShowAddExecutorModal(true)}
            disabled={quotaReached || executorSeats?.limit == null}
            title={quotaReached ? 'Your package Contractor limit has been reached' : executorSeats?.limit == null ? 'An active package is required' : undefined}
            className="sb-create disabled:cursor-not-allowed disabled:opacity-50"
          >
            Add New Contractor
          </button>
        </div>

        <section className="mb-5 flex max-w-xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm" aria-labelledby="executor-quota-title">
          <div className="h-1 bg-brand-500" />
          <div className="p-5">
            <h2 id="executor-quota-title" className="inline-flex rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-900">Contractor limit</h2>
            {quotaConfigured ? <>
              <div className="mt-4 border-t border-gray-100 pt-4">
                <p className="text-sm font-semibold text-gray-800">{executorSeats.used} / {executorSeats.limit} Contractor companies used</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-label="Contractor companies used" aria-valuenow={executorSeats.used} aria-valuemin={0} aria-valuemax={executorSeats.limit}><div className={`h-full rounded-full ${quotaReached ? 'bg-amber-500' : 'bg-brand-500'}`} style={{ width: `${quotaPercent}%` }}/></div>
                <p className={`mt-2 text-xs ${quotaReached ? 'font-semibold text-amber-800' : 'text-ink-500'}`}>{quotaReached ? 'Limit reached. Add a Contractor slot to create another company.' : `${quotaRemaining} ${quotaRemaining === 1 ? 'slot' : 'slots'} available. Each Contractor company uses one slot.`}</p>
              </div>
            </> : <p className="mt-4 text-sm text-gray-600">Choose an active package before adding a Contractor company.</p>}
            {auth?.user?.role_id === 2 && <a href={`${route('manage.package')}#contractor-slots`} className="mt-4 inline-flex rounded-lg bg-ink-900 px-4 py-2 text-xs font-bold text-brand-300 transition hover:bg-ink-800">Add Contractor Slot</a>}
          </div>
        </section>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {/* Table Header with Controls */}
          <div className="flex flex-col md:flex-row justify-between items-center p-4 border-b border-gray-200 space-y-4 md:space-y-0">
            <div className="flex flex-wrap items-center space-x-4">
              <div>
                <label className="mr-2 text-sm text-gray-600">Show</label>
                <select
                  className="select-3d border border-gray-300 rounded pl-3 py-1 text-sm pr-8"
                  value={entriesToShow}
                  onChange={(e) => {
                    setEntriesToShow(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span className="ml-2 text-sm text-gray-600">entries</span>
              </div>
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="Search contractors..."
                className="border border-gray-300 rounded px-4 py-1 pl-8 text-sm w-full md:w-64"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <svg className="absolute left-2.5 top-2 h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">#</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {paginatedCompanies.length > 0 ? (
                  paginatedCompanies.map((company, index) => (
                    <tr key={company.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {startIndex + index + 1}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-medium text-blue-800">
                            {getCompanyInitials(company.name)}
                          </div>
                          {/* code series sits under the name */}
                          <div className="min-w-0">
                            <div className="font-medium text-gray-900">{company.name}</div>
                            {company.code && <div className="mt-0.5 font-mono text-xs font-semibold tracking-wide text-gray-500">{company.code}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 mb-1">
                          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                          <span className="text-sm text-gray-600">{company.email || '-'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                          <span className="text-sm text-gray-500">{company.contact || '-'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full 
                          ${company.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                          {company.status || 'active'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShareCompany(company)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-extrabold text-ink-900 shadow-sm hover:bg-brand-400 active:scale-95 transition"
                            title="Share the public staff registration link"
                          >
                            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                            </svg>
                            Share link
                          </button>
                          <Link
                            href={route('executor.staff', { id: company.id })}
                            className="rounded p-1 text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-900"
                            title="View details"
                            aria-label={`View ${company.name} details`}
                          >
                            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z" /><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" /></svg>
                          </Link>
                          <button
                            type="button"
                            className="rounded p-1 text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-900"
                            onClick={() => handleEdit(company)}
                            title="Edit"
                            aria-label={`Edit ${company.name}`}
                          >
                            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" /></svg>
                          </button>
                          <button
                            type="button"
                            className="rounded p-1 text-red-600 transition-colors hover:bg-red-50 hover:text-red-900"
                            onClick={() => handleDelete(company.id, company.name)}
                            title="Delete"
                            aria-label={`Delete ${company.name}`}
                          >
                            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-4 text-center text-sm text-gray-500">
                      No contractor companies found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="flex flex-col md:flex-row justify-between items-center p-4 border-t border-gray-200 bg-gray-50">
            <div className="mb-4 md:mb-0 text-sm text-gray-600">
              Showing {filteredCompanies.length > 0 ? startIndex + 1 : 0} to {Math.min(startIndex + entriesToShow, filteredCompanies.length)} of {filteredCompanies.length} entries
            </div>
            {totalPages > 1 && (
              <div className="flex space-x-2">
                <button
                  className="px-3 py-1 border border-gray-300 rounded text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    className={`px-3 py-1 rounded text-sm ${currentPage === page ? 'bg-blue-600 text-white' : 'border border-gray-300 text-gray-600 hover:bg-gray-100'}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                ))}
                <button
                  className="px-3 py-1 border border-gray-300 rounded text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Create and edit executor company */}
        {showAddExecutorModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
              {/* Modal Header */}
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">{editingCompany ? 'Edit Contractor Company' : 'Add New Contractor Company'}</h2>
                    <p className="text-sm text-gray-600 mt-1">{editingCompany ? 'Update the company details' : 'Fill in the company details'}</p>
                  </div>
                  <button
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200"
                    onClick={closeModal}
                    aria-label="Close company form"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              <form className="p-6" onSubmit={handleSaveExecutor}>
                {errors && Object.keys(errors).length > 0 && (
                  <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-lg">
                    {Object.values(errors).map((error, index) => (
                      <p key={index} className="text-sm">{error}</p>
                    ))}
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Company Name *</label>
                    <input
                      type="text"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      value={data.name}
                      onChange={(e) => {
                        const capitalized = e.target.value
                          .toLowerCase()
                          .replace(/(^\w|\s\w)/g, (letter) => letter.toUpperCase());
                        setData('name', capitalized);
                      }}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Contact Email *</label>
                    <input
                      type="email"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      value={data.email}
                      onChange={(e) => setData('email', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Phone *</label>
                    <PhoneInput
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      value={data.contact}
                      onChange={(e) => setData('contact', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Address *</label>
                    <textarea
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                      rows="3"
                      value={data.address}
                      onChange={(e) => setData('address', e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={processing}
                    className="px-6 py-2 bg-gradient-to-r from-brand-500 to-brand-600 text-ink-900 rounded-lg hover:from-brand-400 hover:to-brand-500 font-medium shadow-md hover:shadow-lg disabled:opacity-50"
                  >
                    {processing ? 'Saving...' : editingCompany ? 'Save Changes' : 'Add Contractor'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
      <ShareSubconLink company={shareCompany} open={!!shareCompany} onClose={() => setShareCompany(null)} />
    </AppLayout>
  );
};

export default ExecutorManagement;
