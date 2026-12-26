"use client";
import { useState } from "react";
import { supabase } from "../lib/supabase.js";
const fieldClass = "w-full px-4 py-3 rounded-xl border border-gray-300 text-sm";
const actionClass = "w-full py-3 rounded-xl bg-brand-500 text-white font-bold hover:bg-brand-600 disabled:opacity-60";
export default function CustomerLoginForm({ onLogin }) {
  const [creatingAccount,setCreatingAccount]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  async function authenticate(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const credentials = { email: fields.get("email").trim(), password: fields.get("password") };
    setBusy(true);
    setError("");
    setNotice("");
    try {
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
      setError(creatingAccount
        ? "Création de compte impossible. Vérifie ton adresse et ton mot de passe."
        : "Connexion impossible. Vérifie tes identifiants et la confirmation de ton adresse.");
    } finally {
      setBusy(false);
    }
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
