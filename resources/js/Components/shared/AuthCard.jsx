/** Centred card used by the forgot password and change password pages. */
export default function AuthCard({ title, intro, children }) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAFAF9] p-4">
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
                <img src="/images/sbc-logo.png" alt="Safety Buddy" className="mx-auto h-16 w-16 rounded-full" />
                <h1 className="mt-4 text-center text-2xl font-bold text-ink-950">{title}</h1>
                <p className="mb-6 mt-2 text-center text-sm text-gray-600">{intro}</p>
                {children}
            </div>
        </div>
    );
}
