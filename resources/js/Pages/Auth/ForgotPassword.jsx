import AuthCard from '@/Components/shared/AuthCard';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect } from 'react';

export default function ForgotPassword() {
    const { flash = {} } = usePage().props;
    const { data, setData, post, processing, errors, setError } = useForm({ email: '' });

    const submit = (e) => {
        e.preventDefault();
        post('/forgot-password', { preserveScroll: true });
    };

    // the request limit answers with an error page, not a form error
    useEffect(() => router.on('invalid', (event) => {
        if (event.detail.response.status === 429) {
            event.preventDefault();
            setError('email', 'Too many requests. Please wait a minute and try again.');
        }
    }), []);

    return (
        <AuthCard title="Forgot password?" intro="Enter your email and we will send you a temporary password.">
            <Head title="Forgot password" />
            {flash.success && <p className="mb-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{flash.success}</p>}
            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email address</label>
                    <input id="email" type="email" required autoFocus autoComplete="email" value={data.email} onChange={(e) => setData('email', e.target.value)} className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-brand-500 focus:ring-brand-500" />
                    {errors.email && <p className="mt-2 text-sm text-red-600" role="alert">{errors.email}</p>}
                </div>
                <button type="submit" disabled={processing} className="w-full rounded-lg bg-brand-500 px-4 py-3 text-sm font-bold text-ink-900 disabled:opacity-60">
                    {processing ? 'Sending...' : 'Send temporary password'}
                </button>
            </form>
            <p className="mt-5 text-center text-sm"><Link href="/login" className="font-medium text-brand-800 hover:underline">Back to sign in</Link></p>
        </AuthCard>
    );
}
