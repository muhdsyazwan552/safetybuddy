import React, { useState } from 'react';
import PhoneInput from '@/Components/PhoneInput';
import { Head, Link, useForm } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import SystemAdminLayout from '@/Layouts/SystemAdminLayout';
import { AdminTablePagination, useAdminTablePagination } from './adminTablePagination';

const Field = ({ label, children }) => <label className="block"><span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</span>{children}</label>;
const inputClass = 'w-full rounded-md border-slate-300 text-sm focus:border-blue-600 focus:ring-blue-600';

export default function Users({ title, users, roles, companies }) {
  const [editingUser, setEditingUser] = useState(null);
  const pagination = useAdminTablePagination(users);
  const edit = useForm({ name: '', email: '', phone: '', password: '', password_confirmation: '', role_id: '', company_id: '' });

  const openEdit = (user) => {
    setEditingUser(user);
    edit.setData({ name: user.name || '', email: user.email || '', phone: user.phone || '', password: '', password_confirmation: '', role_id: String(user.role_id || ''), company_id: user.company_id ? String(user.company_id) : '' });
    edit.clearErrors();
  };

  return (
    <>
      <Head title={title} />
      <SystemAdminLayout title={title} description="All user accounts, their roles and company assignments.">
          <div>
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4"><div><h2 className="font-bold text-slate-800">All users</h2><p className="text-sm text-slate-500">Change roles, company assignments, and passwords from Edit.</p></div><Link href={route('system.admin.users.create')} className="inline-flex items-center gap-2 rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-800"><Plus size={16} /> Create user</Link></div><div className="overflow-x-auto"><table className="min-w-full divide-y divide-slate-200 text-sm"><thead className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500"><tr><th className="px-4 py-3 w-12">#</th><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Company</th><th className="px-4 py-3">Created</th><th className="px-4 py-3" /></tr></thead><tbody className="divide-y divide-slate-100">{pagination.rows.map((user, index) => <tr key={user.id}><td className="px-4 py-3 text-slate-500">{pagination.from + index}</td><td className="px-4 py-3"><p className="font-semibold text-slate-800">{user.name}</p><p className="text-xs text-slate-500">{user.email}</p></td><td className="px-4 py-3">{user.role?.display_name || user.role?.name || 'No role'}</td><td className="px-4 py-3">{user.company?.name || '—'}</td><td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{user.created_at ? new Date(user.created_at).toLocaleDateString('en-MY') : '—'}</td><td className="px-4 py-3 text-right"><button onClick={() => openEdit(user)} className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Edit</button></td></tr>)}</tbody></table></div><AdminTablePagination pagination={pagination} /></section>
          </div>
      </SystemAdminLayout>
      {editingUser && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"><form onSubmit={(event) => { event.preventDefault(); edit.put(route('system.admin.users.update', editingUser.id), { onSuccess: () => setEditingUser(null) }); }} className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"><div className="flex items-start justify-between"><div><h2 className="text-lg font-bold text-slate-800">Edit user</h2><p className="text-sm text-slate-500">Leave password blank to keep it unchanged.</p></div><button type="button" onClick={() => setEditingUser(null)} className="text-xl text-slate-400">×</button></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><Field label="Full name"><input className={inputClass} value={edit.data.name} onChange={(e) => edit.setData('name', e.target.value)} required /></Field><Field label="Email"><input type="email" className={inputClass} value={edit.data.email} onChange={(e) => edit.setData('email', e.target.value)} required /></Field><Field label="Phone"><PhoneInput className={inputClass} value={edit.data.phone} onChange={(e) => edit.setData('phone', e.target.value)} /></Field><Field label="Role"><select className={inputClass} value={edit.data.role_id} onChange={(e) => edit.setData('role_id', e.target.value)} required>{roles.map((role) => <option key={role.id} value={role.id}>{role.display_name || role.name}</option>)}</select></Field><Field label="Company"><select className={inputClass} value={edit.data.company_id} onChange={(e) => edit.setData('company_id', e.target.value)}><option value="">No company</option>{companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}</select></Field><div /><Field label="New password"><input type="password" minLength="10" className={inputClass} value={edit.data.password} onChange={(e) => edit.setData('password', e.target.value)} /></Field><Field label="Confirm password"><input type="password" minLength="10" className={inputClass} value={edit.data.password_confirmation} onChange={(e) => edit.setData('password_confirmation', e.target.value)} /></Field></div>{Object.values(edit.errors).map((error) => <p key={error} className="mt-3 text-xs text-red-600">{error}</p>)}<div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setEditingUser(null)} className="rounded-md px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button><button disabled={edit.processing} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{edit.processing ? 'Saving…' : 'Save changes'}</button></div></form></div>}
    </>
  );
}
