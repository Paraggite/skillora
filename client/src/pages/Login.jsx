import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api from '../services/api';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const nav = useNavigate();

    async function submit(e) {
        e.preventDefault();
        setBusy(true);
        setError('');

        try {
            const { data } = await api.post('/auth/login', {
                email,
                password
            });

            localStorage.setItem(
                'skillora-user',
                JSON.stringify(data.user)
            );
            window.dispatchEvent(new Event('skillora-user-updated'));

            if (data.user.role === 'employee') {
                nav('/home', { replace: true });
            } else if (data.user.role === 'company') {
                nav('/company/overview', { replace: true });
            } else {
                setError('Invalid account role.');
            }

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to sign in. Check your details and try again.'
            );
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="h-screen w-full overflow-hidden bg-[#f7f6fc] flex flex-col items-center justify-center px-4">

            {/* Brand */}
            <div className="flex items-center gap-2 mb-5">
                <div className="flex items-center gap-[3px] -skew-x-12">
                    <span className="w-1.5 h-5 rounded-full bg-violet-600" />
                    <span className="w-1.5 h-7 rounded-full bg-violet-600" />
                    <span className="w-1.5 h-4 rounded-full bg-violet-600" />
                </div>

                <h2 className="text-2xl font-extrabold tracking-tight text-[#242044]">
                    skillora
                </h2>
            </div>

            {/* Login Card */}
            <div className="w-full max-w-[420px] bg-white rounded-2xl border border-gray-100 shadow-xl shadow-violet-100/60 px-7 py-7">

                <span className="text-[10px] font-bold tracking-[1.8px] text-violet-600">
                    YOUR PROFESSIONAL JOURNEY STARTS HERE
                </span>

                <h1 className="text-[27px] font-bold text-gray-900 mt-3">
                    Welcome to Skillora.
                </h1>

                <p className="text-sm text-gray-500 leading-5 mt-2 mb-6">
                    Where people, skills, and opportunities come together.
                    Discover your potential and showcase your work.
                </p>

                <form onSubmit={submit} className="space-y-4">

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                            Work email
                        </label>

                        <input
                            type="email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            placeholder="you@company.com"
                            autoComplete="username"
                            required
                            className="w-full px-4 py-3 text-sm rounded-xl border border-gray-200 bg-gray-50 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                            Password
                        </label>

                        <input
                            type="password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            required
                            className="w-full px-4 py-3 text-sm rounded-xl border border-gray-200 bg-gray-50 outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                        />
                    </div>

                    {error && (
                        <p className="text-sm text-red-600 bg-red-50 rounded-lg p-2.5">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={busy}
                        className="w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-sm font-semibold py-3 rounded-xl transition-all shadow-lg shadow-violet-200"
                    >
                        {busy ? 'Signing in...' : 'Sign in'}
                        <ArrowRight size={16} />
                    </button>

                </form>

                <div className="mt-5 pt-4 border-t border-gray-100 text-center">
                    <p className="text-sm text-gray-500">
                        New to Skillora?{' '}
                        <Link
                            to="/register"
                            className="font-semibold text-violet-600 hover:text-violet-700"
                        >
                            Create an account
                        </Link>
                    </p>
                </div>

            </div>
            <p>opa@gmail.com   password= 123456789</p>
            <p>company netlink@gmail.com password 123456789</p>
            <p className="text-[11px] text-gray-400 mt-4">
                © 2026 Skillora. All rights reserved.
            </p>

        </div>
    );
}