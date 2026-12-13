import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { motion } from 'framer-motion';
import customerApi from '../../services/customerApi';

export default function CustomerForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError('');
    try {
      await customerApi.post('/customer/auth/forgot-password', { email });
      setSubmitted(true);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to send reset email right now.'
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

        {!submitted ? (
          <>
            <h1 className="text-2xl font-bold text-[#202B3C]">
              Customer Password Reset
            </h1>
            <p className="text-sm text-[#778398] mt-1">
              Enter your portal email address to receive a password reset link.
            </p>
            {error && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#202B3C] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#778398] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Sending Email...' : 'Send Reset Link'}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center py-4">
            <div className="w-12 h-12 rounded-2xl bg-[#12A8A0]/10 text-[#12A8A0] flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#202B3C]">
              Reset Email Sent
            </h2>
            <p className="text-xs text-[#778398] mt-1.5 leading-relaxed">
              Check your inbox at{' '}
              <span className="font-semibold text-[#202B3C]">{email}</span> for
              your password reset link.
            </p>
            <Link
              to="/portal/login"
              className="mt-5 inline-block text-xs font-semibold text-[#5367E8] hover:underline"
            >
              Back to Customer Login
            </Link>
          </div>
        )}
      </motion.div>
    </div>
  );
}
