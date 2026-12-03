import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';

/**
 * Full reload of the system from the top bar (installed / home-screen apps have
 * no browser refresh button). `confirm` guards pages where typed data would be lost.
 */
export default function ReloadButton({ confirm = false, className = '' }) {
    const [loading, setLoading] = useState(false);

    const reload = () => {
        if (confirm && !window.confirm('Reload the system? Anything not saved on this page will be lost.')) return;
        setLoading(true);
        window.location.reload();
    };

    return (
        <button
            type="button"
            onClick={reload}
            disabled={loading}
            className={`flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-brand-500/60 px-2.5 text-xs font-bold text-brand-400 hover:bg-white/5 active:bg-white/10 disabled:opacity-70 ${className}`}
            aria-label="Reload the whole system"
            title="Reload the whole system to get the latest version and data"
        >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Reloading…' : 'Reload'}</span>
        </button>
    );
}
