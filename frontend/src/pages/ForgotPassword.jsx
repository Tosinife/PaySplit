import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { requestPasswordReset } from "../services/api";
import { PaysplitLogo } from '../components/PaysplitLogo'

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await requestPasswordReset(email.trim());
      setMessage(response.message);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F7F7] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#EFEFEF] bg-white p-6 shadow-[0_4px_24px_rgba(0,0,0,0.04)] sm:p-8">
        <div className="mb-7">
          <Link
            to="/login"
            aria-label="Back to login"
            className="mb-5 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#EFEFEF] bg-[#FBFBFB] text-[#111827] transition hover:bg-[#F2F2F2]"
          >
            <ArrowLeft size={16} />
          </Link>

          <div className="flex items-center gap-2">
            <PaysplitLogo className="h-5 w-5 text-[#0088FF]" slashColor="#FFFFFF" />
            <span className="text-lg font-bold tracking-tight text-[#000000]">
              PaySplit
            </span>
          </div>

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-[#000000]">
            Forgot Password
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-[#767676]">
            Enter your registered email to reset password.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#414141]">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full rounded-xl border border-[#EFEFEF] bg-[#FBFBFB] px-4 py-3 text-sm text-[#111827] outline-none transition placeholder:text-[#767676] focus:border-[#0088FF] focus:bg-white focus:ring-2 focus:ring-[#0088FF]/15"
            />
          </div>

          {message && (
            <div className="rounded-xl border border-[#34C759]/25 bg-[#34C759]/12 p-3.5 text-xs font-medium text-[#238A3E]">
              {message}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-[#FF3830]/25 bg-[#FF3830]/12 p-3.5 text-xs font-medium text-[#C9211A]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#0088FF] py-3 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(0,136,255,0.3)] transition hover:bg-[#007CE8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Sending..." : "Continue"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#767676]">
          Remember your password?{" "}
          <Link to="/login" className="font-semibold text-[#0088FF] hover:underline">
            Back to Login
          </Link>
        </p>
      </div>
    </div>
  );
}