"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { supabase } from "../../lib/supabase.js";
import { formatFitnessPrice } from "../../lib/fitnessPrice.js";

const fieldClass = "w-full px-4 py-3 rounded-xl border border-gray-300 text-sm";
const actionClass = "w-full py-3 rounded-xl bg-brand-500 text-white font-bold hover:bg-brand-600 disabled:opacity-60";

export default function FitnessSubscriptionDialog({ plan, onClose }) {
  const dialog = useRef(null);
  const [session, setSession] = useState(undefined);
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [subscription, setSubscription] = useState(null);

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => {
      data.subscription.unsubscribe();
      node.close();
    };
  }, []);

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
      }
    } catch {
      setError(creatingAccount
        ? "Création de compte impossible. Vérifie ton adresse et ton mot de passe."
        : "Connexion impossible. Vérifie tes identifiants et la confirmation de ton adresse.");
    } finally {
      setBusy(false);
    }
  }

  async function subscribe(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        setSession(null);
        setError("Connecte-toi à nouveau pour confirmer ta souscription.");
        return;
      }
      const response = await fetch("/api/fitness/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ planId: plan.id }),
      });
      switch (response.status) {
        case 201:
          setSubscription(await response.json());
          break;
        case 401:
          setError("Session refusée. Reconnecte-toi pour poursuivre.");
          setSession(null);
          break;
        case 409:
          setError("Tu as déjà un abonnement actif.");
          break;
        case 422:
          setError("Cette formule n’est plus disponible. Recharge la page pour consulter les formules actives.");
          break;
        default:
          setError("La souscription n’a pas pu être confirmée. Réessaie plus tard.");
      }
    } catch {
      setError("La souscription n’a pas pu être confirmée. Réessaie plus tard.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="fitness-subscription-title"
      className="m-auto w-[min(92vw,32rem)] max-h-[85vh] overflow-y-auto rounded-2xl bg-white p-8 text-ink shadow-2xl backdrop:bg-black/50"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <button type="button" onClick={onClose} disabled={busy} aria-label="Fermer" className="absolute top-4 right-4 p-2">
        <X className="w-5 h-5" />
      </button>
      <h3 id="fitness-subscription-title" className="mb-2 pr-8 font-heading font-bold text-xl">{plan.name}</h3>
      <p className="mb-6 text-sm text-gray-600">{formatFitnessPrice(plan.price)} · {plan.durationDays} jours</p>
      {error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}
      {subscription ? (
        <div role="status">
          <p className="font-semibold">Ton abonnement est actif.</p>
          <p className="mt-2 text-sm text-gray-600">Le règlement se fait à la salle GFitness.</p>
        </div>
      ) : session === undefined ? (
        <p role="status">Vérification de ta session…</p>
      ) : session ? (
        <form onSubmit={subscribe} className="space-y-4">
          <p className="text-sm">Connecté avec {session.user.email}. Le règlement se fait à la salle.</p>
          <button type="submit" className={actionClass} disabled={busy}>
            {busy ? "Confirmation…" : "Confirmer mon abonnement"}
          </button>
        </form>
      ) : (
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
      )}
    </dialog>
  );
}
