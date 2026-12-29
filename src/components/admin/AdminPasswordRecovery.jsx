"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { neonAuth } from "../../lib/neonPocAuth.js";

const fieldClass = "w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-brand-400";

export default function AdminPasswordRecovery({ initialEmail, onBack }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState(initialEmail);
  const [phase, setPhase] = useState("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const k = "admin.login.recovery.";

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      if (phase === "email") {
        const address = String(fields.get("email")).trim();
        const response = await neonAuth.emailOtp.sendVerificationOtp({ email: address, type: "forget-password" });
        if (response.error) throw response.error;
        setEmail(address);
        setPhase("code");
      } else {
        const otp = String(fields.get("otp")).trim();
        const password = String(fields.get("password"));
        const response = await neonAuth.emailOtp.resetPassword({ email, otp, password });
        if (response.error) throw response.error;
        setPhase("done");
      }
    } catch {
      setError(t(k + (phase === "email" ? "sendError" : "resetError")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-8 shadow-xl">
      <h2 className="font-heading text-xl font-bold text-ink">{t(k + "title")}</h2>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {phase === "email" && (
        <label className="grid gap-1 text-sm font-semibold">
          {t("admin.login.email")}
          <input autoComplete="email" type="email" name="email" defaultValue={email} required className={fieldClass} />
        </label>
      )}
      {phase === "code" && (
        <>
          <p role="status" className="text-sm text-gray-600">{t(k + "sent")}</p>
          <label className="grid gap-1 text-sm font-semibold">
            {t(k + "code")}
            <input name="otp" autoComplete="one-time-code" inputMode="numeric" required className={fieldClass} />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            {t(k + "newPassword")}
            <input name="password" type="password" autoComplete="new-password" minLength={8} required className={fieldClass} />
          </label>
        </>
      )}
      {phase === "done" && <p role="status" className="text-sm text-green-800">{t(k + "success")}</p>}
      {phase !== "done" && (
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-brand-500 px-4 py-3 font-semibold text-white hover:bg-brand-600 disabled:opacity-60">
          {busy ? t("common.loading") : t(k + (phase === "email" ? "send" : "save"))}
        </button>
      )}
      <button type="button" onClick={onBack} disabled={busy} className="text-sm font-semibold text-brand-700 underline">
        {t(k + "back")}
      </button>
    </form>
  );
}
