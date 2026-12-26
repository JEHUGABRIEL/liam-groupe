"use client";

import { useState } from "react";
import { apiRequest, jsonRequest } from "../lib/api/client.ts";
import { formatFitnessPrice } from "../lib/fitnessPrice.js";

const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm";
const merchants = [
  { source: "boutique", route: "shop", itemKey: "productId", label: "Boutique" },
  { source: "ogab", route: "restaurant", itemKey: "menuItemId", label: "O’GAB" },
];

export default function GuestCheckout({ items, removeSource }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipts, setReceipts] = useState([]);
  const [orderNo, setOrderNo] = useState("");
  const [tracking, setTracking] = useState(null);
  const [trackingBusy, setTrackingBusy] = useState(false);
  const [trackingError, setTrackingError] = useState("");
  const groups = merchants.filter(({ source }) => items.some((item) => item.source === source));

  async function checkout(event) {
    event.preventDefault();
    if (busy) return;
    const source = event.nativeEvent.submitter?.value || groups[0]?.source;
    const merchant = groups.find((group) => group.source === source);
    if (!merchant) return;
    const selected = items.filter((item) => item.source === source);
    const fields = new FormData(event.currentTarget);
    const blank = window.open("about:blank", "_blank");
    if (blank) blank.opener = null;
    setBusy(true);
    setError("");
    try {
      const tableNumber = fields.get("tableNumber")?.trim();
      const result = await apiRequest("/api/" + merchant.route + "/orders/guest", jsonRequest("POST", {
        guestName: fields.get("guestName").trim(),
        guestPhone: fields.get("guestPhone").trim(),
        items: selected.map((item) => ({ [merchant.itemKey]: item.id, quantity: item.quantity })),
        ...(source === "ogab" && tableNumber ? { tableNumber } : {}),
      }));
      setReceipts((previous) => [...previous, result]);
      setOrderNo(result.orderNo);
      removeSource(source);
      const whatsapp = new URL(result.whatsappUrl);
      if (whatsapp.protocol === "https:" && whatsapp.hostname === "wa.me") {
        if (blank && !blank.closed) blank.location.replace(whatsapp.href);
        else window.open(whatsapp.href, "_blank", "noopener,noreferrer");
      } else {
        blank?.close();
      }
    } catch (failure) {
      blank?.close();
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function follow(event) {
    event.preventDefault();
    const reference = orderNo.trim().toUpperCase();
    const route = reference.startsWith("OGAB-") ? "restaurant" : "shop";
    setTrackingBusy(true);
    setTracking(null);
    setTrackingError("");
    try {
      setTracking(await apiRequest("/api/" + route + "/orders/" + encodeURIComponent(reference)));
    } catch (failure) {
      setTrackingError(failure.message);
    } finally {
      setTrackingBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {groups.length > 0 && (
        <form onSubmit={checkout} className="space-y-2">
          <fieldset disabled={busy} className="space-y-2">
            <label className="block text-sm">Nom <input name="guestName" required maxLength={100} className={inputClass} /></label>
            <label className="block text-sm">Téléphone <input type="tel" name="guestPhone" required maxLength={20} className={inputClass} /></label>
            {groups.some(({ source }) => source === "ogab") && (
              <label className="block text-sm">Numéro de table O’GAB (facultatif) <input name="tableNumber" maxLength={10} className={inputClass} /></label>
            )}
            {groups.map(({ source, label }) => (
              <button type="submit" key={source} value={source} className="w-full bg-brand-500 text-white font-semibold py-2 rounded-lg">
                {busy ? "Enregistrement…" : "Commander sur WhatsApp · " + label}
              </button>
            ))}
          </fieldset>
        </form>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {receipts.map(({ orderNo: reference, totalAmount, whatsappUrl }) => (
        <p role="status" key={reference} className="text-sm">
          Commande {reference} · {formatFitnessPrice(totalAmount)}{" "}
          {whatsappUrl.startsWith("https://wa.me/") && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="underline">Ouvrir WhatsApp</a>}
        </p>
      ))}
      <form onSubmit={follow} className="flex flex-wrap items-end gap-2">
        <label className="flex-1 text-sm">Numéro de commande
          <input value={orderNo} onChange={(event) => setOrderNo(event.target.value)} placeholder="ORD-… ou OGAB-…" required maxLength={40} className={inputClass} />
        </label>
        <button type="submit" disabled={trackingBusy} className="rounded-lg border px-3 py-2 text-sm">Suivre</button>
      </form>
      {trackingError && <p role="alert" className="text-sm text-red-700">{trackingError}</p>}
      {tracking && <p role="status" className="text-sm">{tracking.orderNo} · {tracking.status} · {formatFitnessPrice(tracking.totalAmount)}</p>}
    </div>
  );
}
