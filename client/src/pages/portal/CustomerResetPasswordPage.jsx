import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { useToast } from '../../context/ToastContext';
import PasswordInput from '../../components/common/PasswordInput';
import customerApi from '../../services/customerApi';

export default function CustomerResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addToast } = useToast();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!token.trim()) {
      setError('Reset token is required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await customerApi.post('/customer/auth/reset-password', {
        token,
        password,
      });
      addToast({
        title: 'Password reset complete',
        message: 'You can now sign in to the Customer Portal.',
        type: 'success',
      });
      navigate('/portal/login');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Reset token is invalid or expired.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white border border-[#E6EAF0] rounded-2xl shadow-sm p-8"
      >
        <Link
          to="/portal/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#778398] hover:text-[#202B3C] mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Customer Login
        </Link>

        <h1 className="text-2xl font-bold text-[#202B3C]">
          Set New Portal Password
        </h1>
        <p className="text-sm text-[#778398] mt-1">
          Enter a new password for your NEXORA Customer Portal account.
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {!searchParams.get('token') && (
            <div>
              <label className="block text-xs font-semibold mb-1">
                Reset Token
              </label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-[#202B3C] mb-1.5">
              New Password
            </label>
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              minLength={6}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#202B3C] mb-1.5">
              Confirm Password
            </label>
            <PasswordInput
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              minLength={6}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
