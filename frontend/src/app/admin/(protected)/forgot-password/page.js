"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mountain, Mail, Lock, Loader2, AlertCircle, KeyRound } from "lucide-react";
import toast from "react-hot-toast";

export default function AdminForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function post(path, body) {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) {
      throw new Error(data.message || "Request failed");
    }
    return data;
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      if (step === "email") {
        const data = await post("/api/auth/forgot-password", { email });
        toast.success(data.message);
        setStep("code");
      } else if (step === "code") {
        const data = await post("/api/auth/forgot-password/verify", { email, code });
        setResetToken(data.resetToken);
        setStep("password");
      } else {
        if (password !== confirm) throw new Error("The two passwords do not match.");
        const data = await post("/api/auth/forgot-password/reset", { email, resetToken, password });
        toast.success(data.message);
        router.push("/admin/login");
      }
    } catch (err) {
      setError(err.message || "Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center space-x-2 mb-4">
            <Mountain className="w-10 h-10 text-blue-600" />
            <span className="text-2xl font-bold text-gray-900">Yatra Himalaya</span>
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Forgot password</h1>
          <p className="text-gray-600">We send a 6-digit code only to the admin email.</p>
        </div>

        <div className="bg-white rounded-lg shadow-xl p-8 border border-gray-200">
          <form onSubmit={onSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md flex items-center space-x-2">
                <AlertCircle className="w-5 h-5" />
                <span className="text-sm">{error}</span>
              </div>
            )}

            {step === "email" && (
              <label className="block text-sm font-medium text-gray-700">
                Admin email
                <span className="relative mt-2 block">
                  <Mail className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md"
                    autoComplete="username"
                  />
                </span>
              </label>
            )}

            {step === "code" && (
              <label className="block text-sm font-medium text-gray-700">
                6-digit code
                <span className="relative mt-2 block">
                  <KeyRound className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                  <input
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md tracking-[0.4em]"
                    autoComplete="one-time-code"
                  />
                </span>
              </label>
            )}

            {step === "password" && (
              <>
                <label className="block text-sm font-medium text-gray-700">
                  New password
                  <span className="relative mt-2 block">
                    <Lock className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                    <input
                      type="password"
                      required
                      minLength={12}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md"
                      autoComplete="new-password"
                    />
                  </span>
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Confirm password
                  <input
                    type="password"
                    required
                    minLength={12}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className="mt-2 block w-full px-3 py-2 border border-gray-300 rounded-md"
                    autoComplete="new-password"
                  />
                </label>
                <p className="text-xs text-gray-500">At least 12 characters, with letters and a number or symbol.</p>
              </>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center py-2 px-4 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : step === "email" ? "Send code" : step === "code" ? "Check code" : "Save password"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm">
            <Link href="/admin/login" className="font-medium text-blue-600 hover:text-blue-700">
              Back to login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
