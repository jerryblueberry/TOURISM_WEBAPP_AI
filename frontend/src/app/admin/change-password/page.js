"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import toast from "react-hot-toast";

export default function AdminChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function post(path, body) {
    const response = await fetch(path, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) throw new Error(data.message || "Request failed");
    return data;
  }

  async function sendCode() {
    setError("");
    setIsLoading(true);
    try {
      const data = await post("/api/auth/change-password/request");
      setSent(true);
      toast.success(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setIsLoading(true);
    try {
      const data = await post("/api/auth/change-password", { currentPassword, code, password });
      toast.success(data.message);
      router.push("/admin/login");
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-semibold text-[color:var(--admin-fg)]">Change password</h1>
      <p className="mt-2 text-sm text-[color:var(--admin-fg-muted)]">
        A 6-digit code is sent only to the admin email. After the password changes, sign in again.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-xl border border-[color:var(--admin-border)] bg-white p-5">
        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <label className="block text-sm font-medium">
          Current password
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"
            autoComplete="current-password"
          />
        </label>

        <button
          type="button"
          onClick={sendCode}
          disabled={isLoading}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          {sent ? "Send a new code" : "Email me a code"}
        </button>

        <label className="block text-sm font-medium">
          6-digit code
          <input
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 tracking-[0.3em]"
            autoComplete="one-time-code"
          />
        </label>

        <label className="block text-sm font-medium">
          New password
          <input
            type="password"
            required
            minLength={12}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"
            autoComplete="new-password"
          />
        </label>

        <label className="block text-sm font-medium">
          Confirm new password
          <input
            type="password"
            required
            minLength={12}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"
            autoComplete="new-password"
          />
        </label>

        <p className="text-xs text-[color:var(--admin-fg-muted)]">At least 12 characters, with letters and a number or symbol.</p>

        <button
          type="submit"
          disabled={isLoading || !sent}
          className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update password"}
        </button>
      </form>
    </div>
  );
}
