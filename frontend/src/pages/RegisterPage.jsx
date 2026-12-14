import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, AlertCircle, Scale } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'attorney',
    organization: '',
    jurisdiction: 'Federal / General',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      await register({
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        organization: form.organization.trim(),
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F5F7FA]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#101B33] p-10 text-white">
        <Link to="/">
          <BrandLogo />
        </Link>

        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C6A15B]">
            Your Intelligent Legal Research Assistant
          </p>
          <h1 className="mt-3 text-3xl font-bold leading-snug">
            Build your private legal knowledge base in minutes.
          </h1>
          <ul className="mt-6 space-y-3 text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <Scale className="h-4 w-4 shrink-0 text-[#C6A15B]" />
              Upload multi-page contracts, briefs, and statutes
            </li>
            <li className="flex items-center gap-2.5">
              <Scale className="h-4 w-4 shrink-0 text-[#C6A15B]" />
              Run semantic search with Gemini embeddings
            </li>
            <li className="flex items-center gap-2.5">
              <Scale className="h-4 w-4 shrink-0 text-[#C6A15B]" />
              Generate structured legal executive summaries
            </li>
          </ul>
        </div>

        <p className="text-xs text-slate-400">
          All accounts feature isolated document libraries and encrypted JWT sessions.
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-center px-6 py-10 lg:col-span-7 sm:px-12">
        <div className="mx-auto w-full max-w-lg">
          <div className="mb-6 lg:hidden">
            <Link to="/">
              <BrandLogo dark />
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
            <h2 className="text-2xl font-bold text-[#101B33]">
              Create your LEXORA account
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Set up your private AI legal research workspace.
            </p>

            {error && (
              <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    placeholder="Aria Vance"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none focus:ring-2 focus:ring-[#243B64]/15"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
                    Role
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => handleChange('role', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none focus:ring-2 focus:ring-[#243B64]/15"
                  >
                    <option value="attorney">Attorney</option>
                    <option value="counsel">In-House Counsel</option>
                    <option value="paralegal">Paralegal</option>
                    <option value="researcher">Legal Researcher</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  placeholder="aria.vance@lexora-law.com"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none focus:ring-2 focus:ring-[#243B64]/15"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
                    Firm / Organization
                  </label>
                  <input
                    type="text"
                    value={form.organization}
                    onChange={(e) => handleChange('organization', e.target.value)}
                    placeholder="Vance & Partners LLP"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none focus:ring-2 focus:ring-[#243B64]/15"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
                    Primary Jurisdiction
                  </label>
                  <input
                    type="text"
                    value={form.jurisdiction}
                    onChange={(e) => handleChange('jurisdiction', e.target.value)}
                    placeholder="Federal / New York"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none focus:ring-2 focus:ring-[#243B64]/15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
                  Password (min. 8 characters)
                </label>
                <div className="relative mt-1.5">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) => handleChange('password', e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none focus:ring-2 focus:ring-[#243B64]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#243B64]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#243B64] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1D3154] disabled:opacity-60 transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating Workspace...
                  </>
                ) : (
                  'Create Account'
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-[#243B64] hover:text-[#C6A15B] transition-colors"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
