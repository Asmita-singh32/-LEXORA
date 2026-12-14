import { useEffect, useState } from 'react';
import {
  User,
  ShieldCheck,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Database,
  Cpu,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { healthAPI } from '../services/api';

export default function SettingsPage() {
  const { user, stats, updateProfile } = useAuth();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    role: user?.role || 'researcher',
    organization: user?.organization || '',
    jurisdiction: user?.jurisdiction || 'Federal / General',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });
  const [health, setHealth] = useState(null);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        role: user.role || 'researcher',
        organization: user.organization || '',
        jurisdiction: user.jurisdiction || 'Federal / General',
      });
    }
  }, [user]);

  useEffect(() => {
    healthAPI
      .check()
      .then(setHealth)
      .catch(() => {});
  }, []);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    setSavingProfile(true);
    try {
      await updateProfile(profileForm);
      setProfileMsg({
        type: 'success',
        text: 'Profile settings updated successfully.',
      });
    } catch (err) {
      setProfileMsg({
        type: 'error',
        text: err.message || 'Failed to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });

    if (passwordForm.newPassword.length < 8) {
      setPasswordMsg({
        type: 'error',
        text: 'New password must be at least 8 characters.',
      });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMsg({
        type: 'error',
        text: 'New password and confirmation do not match.',
      });
      return;
    }

    setSavingPassword(true);
    try {
      await updateProfile({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setPasswordMsg({
        type: 'success',
        text: 'Password updated successfully.',
      });
    } catch (err) {
      setPasswordMsg({
        type: 'error',
        text: err.message || 'Failed to update password.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#C6A15B]">
          Workspace Account
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#101B33]">
          Profile &amp; Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your legal researcher profile, security credentials, and RAG engine
          status.
        </p>
      </div>

      {/* Account Overview Banner */}
      <div className="rounded-2xl bg-[#101B33] p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#243B64] border border-[#C6A15B]/60 text-lg font-bold text-[#C6A15B]">
            {(user?.name || 'L')
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-bold">{user?.name}</h2>
            <p className="text-xs text-slate-300">{user?.email}</p>
            <span className="mt-1.5 inline-block rounded bg-[#243B64] px-2.5 py-0.5 text-[11px] font-medium capitalize text-[#D9BA7C]">
              {user?.role}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-5 border-t sm:border-t-0 sm:border-l border-white/10 pt-4 sm:pt-0 sm:pl-6 text-center">
          <div>
            <p className="text-xl font-bold">{stats.totalDocuments ?? 0}</p>
            <p className="text-[11px] text-slate-300">Docs</p>
          </div>
          <div>
            <p className="text-xl font-bold">{stats.totalChunks ?? 0}</p>
            <p className="text-[11px] text-slate-300">Vectors</p>
          </div>
          <div>
            <p className="text-xl font-bold">{stats.totalChats ?? 0}</p>
            <p className="text-[11px] text-slate-300">Chats</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Form */}
        <form
          onSubmit={handleProfileSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <User className="h-4 w-4 text-[#C6A15B]" />
            <h3 className="text-base font-semibold text-[#101B33]">
              Profile Information
            </h3>
          </div>

          {profileMsg.text && (
            <div
              className={`flex items-center gap-2 rounded-lg p-3 text-xs ${
                profileMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}
            >
              {profileMsg.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{profileMsg.text}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
              Full Name
            </label>
            <input
              type="text"
              required
              value={profileForm.name}
              onChange={(e) =>
                setProfileForm((p) => ({ ...p, name: e.target.value }))
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
              Role
            </label>
            <select
              value={profileForm.role}
              onChange={(e) =>
                setProfileForm((p) => ({ ...p, role: e.target.value }))
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none"
            >
              <option value="attorney">Attorney</option>
              <option value="counsel">In-House Counsel</option>
              <option value="paralegal">Paralegal</option>
              <option value="researcher">Legal Researcher</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
              Firm / Organization
            </label>
            <input
              type="text"
              value={profileForm.organization}
              onChange={(e) =>
                setProfileForm((p) => ({ ...p, organization: e.target.value }))
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
              Primary Jurisdiction
            </label>
            <input
              type="text"
              value={profileForm.jurisdiction}
              onChange={(e) =>
                setProfileForm((p) => ({ ...p, jurisdiction: e.target.value }))
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-lg bg-[#243B64] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D3154] disabled:opacity-60 transition-colors"
          >
            {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Profile Changes
          </button>
        </form>

        {/* Security & Password Form */}
        <div className="space-y-6">
          <form
            onSubmit={handlePasswordSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-4"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <KeyRound className="h-4 w-4 text-[#C6A15B]" />
              <h3 className="text-base font-semibold text-[#101B33]">
                Change Password
              </h3>
            </div>

            {passwordMsg.text && (
              <div
                className={`flex items-center gap-2 rounded-lg p-3 text-xs ${
                  passwordMsg.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}
              >
                {passwordMsg.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{passwordMsg.text}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
                Current Password
              </label>
              <input
                type="password"
                required
                value={passwordForm.currentPassword}
                onChange={(e) =>
                  setPasswordForm((p) => ({
                    ...p,
                    currentPassword: e.target.value,
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[#243B64]">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm((p) => ({
                    ...p,
                    confirmPassword: e.target.value,
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#101B33] focus:border-[#243B64] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex items-center gap-2 rounded-lg bg-[#243B64] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D3154] disabled:opacity-60 transition-colors"
            >
              {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
              Update Password
            </button>
          </form>

          {/* System Health Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <ShieldCheck className="h-4 w-4 text-[#C6A15B]" />
              <h3 className="text-base font-semibold text-[#101B33]">
                RAG Engine Status
              </h3>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-slate-600">
                  <Database className="h-4 w-4 text-[#243B64]" />
                  MongoDB Atlas Vector Store
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                    health?.database?.connected
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {health?.database?.connected ? 'Connected' : 'Pending Setup'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-slate-600">
                  <Cpu className="h-4 w-4 text-[#243B64]" />
                  Google Gemini AI &amp; Embeddings
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                    health?.configuration?.geminiConfigured
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {health?.configuration?.geminiConfigured
                    ? 'Configured'
                    : 'API Key Needed'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
