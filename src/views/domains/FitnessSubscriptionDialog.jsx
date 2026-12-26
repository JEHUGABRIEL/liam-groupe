"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { apiRequest, jsonRequest } from "../../lib/api/client.ts";
import { formatFitnessPrice } from "../../lib/fitnessPrice.js";

const actionClass = "w-full py-3 rounded-xl bg-brand-500 text-white font-bold hover:bg-brand-600 disabled:opacity-60";

export default function FitnessSubscriptionDialog({ plan, onClose, onSubscribed }) {
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [subscription, setSubscription] = useState(null);

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  async function subscribe(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest("/api/fitness/subscriptions", {
        ...jsonRequest("POST", { planId: plan.id }), requireAuth: true,
      });
      setSubscription(result);
      onSubscribed?.();
    } catch (failure) {
      setError(failure.message);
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
      ) : (
        <form onSubmit={subscribe} className="space-y-4">
          <p className="text-sm">Le règlement se fait à la salle.</p>
          <button type="submit" className={actionClass} disabled={busy}>
            {busy ? "Confirmation…" : "Confirmer mon abonnement"}
          </button>
        </form>
      )}
    </dialog>
  );
}
