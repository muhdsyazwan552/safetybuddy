import React, { useState, useEffect } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { caseState, caseStateOf } from '@/Components/shared/caseState';
import StatusCards from '@/Components/shared/StatusCards';
import { AlertTriangle, CheckCircle2, Layers } from 'lucide-react'; // Add usePage import
import AppLayout from '@/Pages/Admin/Company/Safety/Layout';
import TableViewIcon, { tableViewActionClass } from '@/Components/shared/TableViewIcon';
import { showAlert } from '@/Helpers/alert';

const ClientComplaint = ({ title, auth, clientComplaints = [] }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [entriesToShow, setEntriesToShow] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  
  // Get flash data from page props
  const { flash } = usePage().props;

  // search first; the status cards count from this list, then the status filter narrows it
  const searched = clientComplaints.filter(cc => {
    const project = cc.inspection?.project?.name?.toLowerCase() ?? '';
    const topic = cc.inspection?.topic?.name?.toLowerCase() ?? '';
    const subcon = cc.inspection?.subcon_company?.name?.toLowerCase() ?? '';
    const inspector = cc.inspection?.inspector?.name?.toLowerCase() ?? '';
    const code = cc.code?.toLowerCase() ?? '';
    const search = searchTerm.toLowerCase();

    const matchSearch = code.includes(search) || project.includes(search) || topic.includes(search)
      || subcon.includes(search) || inspector.includes(search);

    return matchSearch;
  });
  // 'pending' = every case that is not closed yet (awaiting reply, replied or returned)
  const matchesStatus = (item) => statusFilter === 'all'
    || (statusFilter === 'pending' ? caseState(item) !== 'closed' : caseState(item) === statusFilter);
  const filtered = searched.filter(matchesStatus);
  const counts = searched.reduce((acc, item) => { acc[caseState(item)] = (acc[caseState(item)] ?? 0) + 1; return acc; }, {});
  const notClosed = searched.length - (counts.closed ?? 0);
  const chooseStatus = (value) => { setStatusFilter(value); setCurrentPage(1); };

  const totalPages = Math.ceil(filtered.length / entriesToShow);
  const startIndex = (currentPage - 1) * entriesToShow;
  const paginated = filtered.slice(startIndex, startIndex + entriesToShow);

  // Show flash messages when they arrive
  useEffect(() => {
    if (flash?.success) {
      showAlert.success(flash.success);
    }
    if (flash?.error) {
      showAlert.error(flash.error);
    }
    if (flash?.warning) {
      showAlert.warning(flash.warning);
    }
    if (flash?.info) {
      showAlert.info(flash.info);
    }
  }, [flash]);

  return (
    <AppLayout user={auth.user}>
      <Head title={title} />

      <div className="p-6">
        <div className="flex justify-between items-center mb-5">
          <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
        </div>

        {/* Status cards (3D, gradient): click one to show only those cases */}
        <div className="mb-5">
          <StatusCards
            value={statusFilter}
            onChange={chooseStatus}
            cards={[
              { value: 'pending', label: 'Not closed yet', count: notClosed, hint: `${counts.open ?? 0} awaiting reply · ${counts.responded ?? 0} replied · ${counts.returned ?? 0} returned`, Icon: AlertTriangle, tone: 'red' },
              { value: 'closed', label: 'Closed', count: counts.closed ?? 0, hint: 'Reply accepted and closed', Icon: CheckCircle2, tone: 'green' },
              { value: 'all', label: 'All complaints', count: searched.length, hint: 'Every status', Icon: Layers, tone: 'dark' },
            ]}
          />
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {/* Controls */}
          <div className="flex flex-col md:flex-row justify-between items-center p-4 border-b border-gray-200 space-y-4 md:space-y-0">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="mr-2 text-sm text-gray-600">Show</label>
                <select
                  className="select-3d border border-gray-300 rounded pl-3 py-1 text-sm pr-8"
                  value={entriesToShow}
                  onChange={(e) => { setEntriesToShow(Number(e.target.value)); setCurrentPage(1); }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span className="ml-2 text-sm text-gray-600">entries</span>
              </div>

              <div>
                <label className="mr-2 text-sm text-gray-600">Status</label>
                <select
                  className="select-3d border border-gray-300 rounded px-3 py-1 text-sm pr-9"
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                >
                  <option value="all">All</option>
                  <option value="pending">Not closed yet</option>
                  <option value="open">Awaiting reply</option>
                  <option value="responded">Replied</option>
                  <option value="returned">Returned</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="Search complaints..."
                className="border border-gray-300 rounded px-4 py-1 pl-8 text-sm w-64"
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
              <svg className="absolute left-2.5 top-2 h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase">#</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase">Code</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase">Project / Topic</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subcontractor</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {paginated.length > 0 ? paginated.map((cc, index) => (
                  <tr key={cc.id} className="hover:bg-gray-50">
                    <td className="px-3 py-4 text-sm text-gray-900">{startIndex + index + 1}</td>
                    <td className="px-3 py-4 text-sm text-gray-900"><span className="font-mono text-xs font-bold whitespace-nowrap">{cc.code ?? '-'}</span></td>
                    <td className="px-3 py-4 text-sm text-gray-800">
                      <div className="font-medium">{cc.inspection?.project?.name ?? '-'}</div>
                      <div className="text-xs text-gray-500">{cc.inspection?.topic?.name ?? '-'}</div>
                    </td>
                    <td className="px-3 py-4 text-sm text-gray-800">{cc.inspection?.subcon_company?.name ?? '-'}</td>
                    <td className="px-3 py-4 text-sm text-gray-800 whitespace-nowrap">
                      <div>{cc.date_open ? new Date(cc.date_open).toLocaleDateString() : '-'}</div>
                      {cc.date_close && <div className="text-xs text-gray-500">Closed {new Date(cc.date_close).toLocaleDateString()}</div>}
                    </td>
                    <td className="px-3 py-4 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border whitespace-nowrap ${caseStateOf(cc).badge}`}>{caseStateOf(cc).label}</span>
                    </td>
                    <td className="px-3 py-4 text-right text-sm font-medium">
                      <Link
                        href={`/case/cc/${cc.id}`}
                        className={tableViewActionClass}
                        title="View complaint"
                        aria-label="View complaint"
                      >
                        <TableViewIcon />
                      </Link>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="7" className="px-3 py-4 text-center text-sm text-gray-500">
                      No client complaint records found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Footer / Pagination */}
          <div className="flex justify-between items-center p-4 border-t border-gray-200 bg-gray-50">
            <div className="text-sm text-gray-600">
              Showing {filtered.length > 0 ? startIndex + 1 : 0} to {Math.min(startIndex + entriesToShow, filtered.length)} of {filtered.length} entries
            </div>
            {totalPages > 1 && (
              <div className="flex space-x-2">
                <button
                  className="px-3 py-1 border border-gray-300 rounded text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                  onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                  disabled={currentPage === 1}
                >Previous</button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    className={`px-3 py-1 rounded text-sm ${currentPage === page ? 'bg-blue-600 text-white' : 'border border-gray-300 text-gray-600 hover:bg-gray-100'}`}
                    onClick={() => setCurrentPage(page)}
                  >{page}</button>
                ))}
                <button
                  className="px-3 py-1 border border-gray-300 rounded text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                  onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >Next</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default ClientComplaint;
