"use client";
import { useState } from "react";
import { supabase } from "../lib/supabase.js";
import { neonAuth } from "../lib/neonPocAuth.js";
const fieldClass = "w-full px-4 py-3 rounded-xl border border-gray-300 text-sm";
const actionClass = "w-full py-3 rounded-xl bg-brand-500 text-white font-bold hover:bg-brand-600 disabled:opacity-60";
export default function CustomerLoginForm({ onLogin }) {
  const [creatingAccount,setCreatingAccount]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [verificationEmail, setVerificationEmail] = useState("");
  const [notice,setNotice]=useState("");
  async function authenticate(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const credentials = { email: String(fields.get("email") ?? "").trim(), password: String(fields.get("password") ?? "") };
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (neonAuth) {
        if (verificationEmail) {
          const { error } = await neonAuth.emailOtp.verifyEmail({ email: verificationEmail, otp: String(fields.get("otp")) });
          if (error) throw error;
          setVerificationEmail("");
          setCreatingAccount(false);
          if ((await neonAuth.getSession()).data?.user) onLogin();
          else setNotice("Adresse confirmée. Connecte-toi pour continuer.");
        } else if (creatingAccount) {
          const { error } = await neonAuth.signUp.email({ ...credentials, name: credentials.email.split("@")[0] });
          if (error) throw error;
          setVerificationEmail(credentials.email);
        } else {
          const { error } = await neonAuth.signIn.email(credentials);
          if (error) throw error;
          onLogin();
        }
        return;
      }
      const result = creatingAccount
        ? await supabase.auth.signUp({
            ...credentials,
            options: { emailRedirectTo: window.location.origin + window.location.pathname },
          })
        : await supabase.auth.signInWithPassword(credentials);
      if (result.error) throw result.error;
      if (!result.data.session) {
        setCreatingAccount(false);
        setNotice("Consulte tes e-mails pour confirmer ton compte, puis connecte-toi.");
      } else {
        onLogin();
      }
    } catch {
      setError(verificationEmail ? "Le code est invalide ou a expiré." : creatingAccount
        ? "Création de compte impossible. Vérifie ton adresse et ton mot de passe."
        : "Connexion impossible. Vérifie tes identifiants et la confirmation de ton adresse.");
    } finally {
      setBusy(false);
    }
  }


  if (verificationEmail) {
    return <form onSubmit={authenticate} className="space-y-4">
      <p>Entre le code de confirmation envoyé à {verificationEmail}.</p>
      {error && <p role="alert">{error}</p>}
      <label className="block" htmlFor="neon-otp">Code de confirmation</label>
      <input id="neon-otp" name="otp" autoComplete="one-time-code" inputMode="numeric" required className={fieldClass} />
      <button type="submit" disabled={busy} className={actionClass}>Confirmer mon adresse</button>
    </form>;
  }

  return (<>
    {error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}
        <form onSubmit={authenticate} className="space-y-4">
          <p className="text-sm">{creatingAccount ? "Crée ton compte pour continuer." : "Connecte-toi pour confirmer ton abonnement."}</p>
          {notice && <p role="status" className="text-sm">{notice}</p>}
          <label className="block text-sm font-semibold" htmlFor="fitness-email">Adresse e-mail</label>
          <input id="fitness-email" name="email" type="email" autoComplete="email" required className={fieldClass} />
          <label className="block text-sm font-semibold" htmlFor="fitness-password">Mot de passe</label>
          <input id="fitness-password" key={String(creatingAccount)} name="password" type="password" autoComplete={creatingAccount ? "new-password" : "current-password"} required className={fieldClass} />
          <button type="submit" className={actionClass} disabled={busy}>
            {busy ? "Patiente…" : creatingAccount ? "Créer mon compte" : "Me connecter"}
          </button>
          <button type="button" disabled={busy} className="text-sm text-brand-600 underline" onClick={() => {
            setCreatingAccount(!creatingAccount);
            setError("");
            setNotice("");
          }}>
            {creatingAccount ? "J’ai déjà un compte" : "Créer un compte"}
          </button>
        </form>

  </>);
}
