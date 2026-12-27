"use client";

import { useEffect, useState } from "react";
import { apiRequest, jsonRequest } from "../../lib/api/client";

const sections = [
  ["shop", "Commandes boutique", "/api/admin/shop/orders"],
  ["restaurant", "Commandes OGAB", "/api/admin/restaurant/orders"],
  ["plans", "Formules GFitness", "/api/admin/fitness/plans"],
  ["subscriptions", "Abonnements GFitness", "/api/admin/fitness/subscriptions"],
  ["editions", "Éditions Miss Centrafrique", "/api/admin/pageant/editions"],
  ["registrations", "Candidatures Miss Centrafrique", "/api/admin/pageant/registrations"],
];

const labels = {
  PENDING_WHATSAPP: "En attente de confirmation", CONFIRMED: "Confirmée",
  PREPARING: "En préparation", COMPLETED: "Terminée", READY: "Prête", SERVED: "Servie",
  CANCELLED: "Annulé", ACTIVE: "Actif", EXPIRED: "Expiré",
  SUBMITTED: "Soumise", REVIEWING: "En cours de revue", APPROVED: "Approuvée", REJECTED: "Rejetée",
};
const transitions = {
  shop: { PENDING_WHATSAPP: ["CONFIRMED", "CANCELLED"], CONFIRMED: ["PREPARING", "CANCELLED"], PREPARING: ["COMPLETED", "CANCELLED"] },
  restaurant: { PENDING_WHATSAPP: ["CONFIRMED", "CANCELLED"], CONFIRMED: ["PREPARING", "CANCELLED"], PREPARING: ["READY", "CANCELLED"], READY: ["SERVED", "CANCELLED"] },
  registrations: { SUBMITTED: ["REVIEWING", "REJECTED"], REVIEWING: ["APPROVED", "REJECTED"] },
};
const filterStatuses = {
  shop: ["PENDING_WHATSAPP", "CONFIRMED", "PREPARING", "COMPLETED", "CANCELLED"],
  restaurant: ["PENDING_WHATSAPP", "CONFIRMED", "PREPARING", "READY", "SERVED", "CANCELLED"],
  subscriptions: ["ACTIVE", "EXPIRED", "CANCELLED"],
  registrations: ["SUBMITTED", "REVIEWING", "APPROVED", "REJECTED"],
};

const field = "rounded-lg border border-gray-300 bg-white px-3 py-2";
const button = "rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50";
const card = "space-y-3 rounded-xl border border-gray-200 bg-white p-4";
const amount = new Intl.NumberFormat("fr-CF", { style: "currency", currency: "XAF", maximumFractionDigits: 2 });
const money = value => amount.format(value);
const get = (path, init) => apiRequest(path, { ...init, requireAuth: true, cache: "no-store" });

export default function AdminOperations() {
  const [selected, setSelected] = useState("shop");
  const [, title, path] = sections.find(([key]) => key === selected);

  return (
    <section className="space-y-5">
      <h1 className="font-heading text-2xl font-bold">Exploitation</h1>
      <nav aria-label="Opérations métier" className="flex flex-wrap gap-2">
        {sections.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={selected === key}
            className={selected === key ? button : field} onClick={() => setSelected(key)}>
            {label}
          </button>
        ))}
      </nav>
      <OperationsList key={selected} kind={selected} title={title} path={path} />
    </section>
  );
}

function OperationsList({ kind, title, path }) {
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [pending, setPending] = useState(false);
  const [reload, setReload] = useState(0);
  const [editing, setEditing] = useState(null);
  const managesPlans = kind === "plans";
  const canEdit = managesPlans || kind === "editions";

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), size: "20" });
    if (status) params.set("status", status);
    get(managesPlans ? path : path + "?" + params, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(cause => { if (!controller.signal.aborted) setError(cause.message); });
    return () => controller.abort();
  }, [managesPlans, path, page, status, reload]);

  function refresh() {
    setData(null);
    setReload(value => value + 1);
  }

  async function save(suffix, init) {
    setPending(true);
    setError("");
    setFeedback("");
    try {
      await get(path + suffix, init);
      setEditing(null);
      setFeedback("Modification enregistrée.");
      refresh();
    } catch (cause) {
      setError(cause.message);
    } finally {
      setPending(false);
    }
  }

  const rows = managesPlans ? data : data?.content;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="flex flex-wrap items-center gap-3">
        {filterStatuses[kind] && (
          <label className="flex items-center gap-2">
            Statut
            <select className={field} value={status} onChange={event => {
              setData(null);
              setError("");
              setStatus(event.target.value);
              setPage(0);
            }}>
              <option value="">Tous</option>
              {filterStatuses[kind].map(value => <option key={value} value={value}>{labels[value]}</option>)}
            </select>
          </label>
        )}
        {canEdit && <button type="button" className={button} disabled={pending} onClick={() => setEditing({})}>Créer</button>}
        <button type="button" className={field} disabled={pending} onClick={() => { setError(""); refresh(); }}>Actualiser</button>
      </div>

      {error && <p role="alert" className="text-red-700">{error}</p>}
      {feedback && <p role="status" className="text-green-800">{feedback}</p>}
      {editing && <EditRecord key={editing.id ?? "new"} kind={kind} row={editing} pending={pending}
        onCancel={() => setEditing(null)} save={save} />}
      {!rows && !error && <p role="status">Chargement…</p>}
      {rows?.length === 0 && <p>Aucun résultat.</p>}
      {rows?.map(row => (
        <article key={row.id} className={card}>
          <RecordDetails kind={kind} row={row} />
          <div className="flex flex-wrap gap-2">
            {canEdit && <button type="button" disabled={pending} className={field} onClick={() => setEditing(row)}>Modifier</button>}
            {managesPlans && <button type="button" disabled={pending} className={button} onClick={() =>
              save("/" + row.id + "/active", jsonRequest("PATCH", { active: !row.active }))}>
              {row.active ? "Désactiver" : "Réactiver"}
            </button>}
            {kind === "editions" && <button type="button" disabled={pending} className={button} onClick={() =>
              save("/" + row.id + (row.registrationOpen ? "/close" : "/open"), { method: "PATCH" })}>
              {row.registrationOpen ? "Fermer les inscriptions" : "Ouvrir les inscriptions"}
            </button>}
          </div>
          {transitions[kind]?.[row.status] && <StatusForm kind={kind} row={row} pending={pending} save={save} />}
          {kind === "subscriptions" && row.status === "ACTIVE" && <CancelSubscription row={row} pending={pending} save={save} />}
        </article>
      ))}
      {!managesPlans && data?.totalPages > 1 && (
        <nav className="flex flex-wrap items-center gap-3" aria-label="Pagination">
          <button type="button" className={button} disabled={page === 0} onClick={() => { setData(null); setPage(page - 1); }}>Précédent</button>
          <span>Page {page + 1} sur {data.totalPages}</span>
          <button type="button" className={button} disabled={page + 1 >= data.totalPages} onClick={() => { setData(null); setPage(page + 1); }}>Suivant</button>
        </nav>
      )}
    </div>
  );
}

function RecordDetails({ kind, row }) {
  if (kind === "shop" || kind === "restaurant") {
    return <>
      <h3 className="font-semibold">{row.orderNo}</h3>
      <p>{labels[row.status]} · {money(row.totalAmount)}</p>
      <p>{[row.guestName, row.guestPhone, row.tableNumber && "Table " + row.tableNumber].filter(Boolean).join(" · ")}</p>
      <ul className="list-disc pl-5">
        {row.items.map((item, index) => <li key={index}>{item.productName ?? item.itemName} × {item.quantity} · {money(item.unitPrice)} / unité</li>)}
      </ul>
    </>;
  }
  if (kind === "plans") {
    return <>
      <h3 className="font-semibold">{row.name}</h3>
      <p>{row.description}</p>
      <p>{row.durationDays} jours · {money(row.price)} · {row.active ? "Active" : "Désactivée"}</p>
    </>;
  }
  if (kind === "subscriptions") {
    return <>
      <h3 className="font-semibold">{row.planName} · abonnement nº {row.id}</h3>
      <p>Compte {row.userId}</p>
      <p>Du {row.startDate} au {row.endDate} · {money(row.planPrice)} · {labels[row.status]}</p>
    </>;
  }
  if (kind === "editions") {
    return <>
      <h3 className="font-semibold">{row.title} · {row.year}</h3>
      <p>{row.registrationOpen ? "Inscriptions ouvertes" : "Inscriptions fermées"}{row.registrationDeadline && " · Date limite " + row.registrationDeadline}</p>
    </>;
  }
  return <>
    <h3 className="font-semibold">{row.fullName}</h3>
    <p>Édition nº {row.editionId} · {labels[row.status]}</p>
    <p>{[row.city, row.birthDate, row.phone, row.email].filter(Boolean).join(" · ")}</p>
    {row.motivation && <p className="whitespace-pre-wrap">{row.motivation}</p>}
    {row.photoUrl?.startsWith("https://") && (
      <a href={row.photoUrl} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline">Voir la photo</a>
    )}
    {row.rejectionReason && <p>Motif du rejet · {row.rejectionReason}</p>}
  </>;
}

function StatusForm({ kind, row, pending, save }) {
  const [status, setStatus] = useState("");
  return (
    <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
      event.preventDefault();
      const body = { status };
      if (status === "REJECTED") body.rejectionReason = new FormData(event.currentTarget).get("reason").trim();
      save("/" + row.id + "/status", jsonRequest("PATCH", body));
    }}>
      <label className="grid gap-1">
        Nouveau statut
        <select className={field} value={status} onChange={event => setStatus(event.target.value)} required>
          <option value="">Choisir un statut</option>
          {transitions[kind][row.status].map(value => <option key={value} value={value}>{labels[value]}</option>)}
        </select>
      </label>
      {status === "REJECTED" && <label className="grid gap-1">Motif du rejet <textarea className={field} name="reason" required minLength={10} maxLength={500} /></label>}
      <button className={button} disabled={pending || !status}>Appliquer le statut</button>
    </form>
  );
}

function CancelSubscription({ row, pending, save }) {
  return (
    <details>
      <summary className="cursor-pointer font-medium text-red-700">Annuler l’abonnement</summary>
      <form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={event => {
        event.preventDefault();
        const reason = new FormData(event.currentTarget).get("reason").trim();
        save("/" + row.id + "/cancel", jsonRequest("PATCH", reason ? { reason } : {}));
      }}>
        <label className="grid gap-1">Motif (facultatif) <input className={field} name="reason" maxLength={500} /></label>
        <button className={button} disabled={pending}>Confirmer l’annulation</button>
      </form>
    </details>
  );
}

function EditRecord({ kind, row, pending, onCancel, save }) {
  const plan = kind === "plans";
  const editing = row.id != null;
  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const body = plan ? {
      name: data.get("name").trim(),
      description: data.get("description").trim() || null,
      durationDays: Number(data.get("durationDays")),
      price: Number(data.get("price")),
    } : {
      title: data.get("title").trim(),
      registrationDeadline: data.get("registrationDeadline") || null,
      ...(!editing && { year: Number(data.get("year")) }),
    };
    save(editing ? "/" + row.id : "", jsonRequest(editing ? "PUT" : "POST", body));
  }

  return (
    <form className={card} onSubmit={submit}>
      <h3 className="font-semibold">{editing ? "Modifier" : "Créer"} {plan ? "une formule" : "une édition"}</h3>
      {plan ? <>
        <label className="grid gap-1">Nom <input className={field} name="name" defaultValue={row.name} required maxLength={100} /></label>
        <label className="grid gap-1">Description <textarea className={field} name="description" defaultValue={row.description} /></label>
        <label className="grid gap-1">Durée en jours <input className={field} name="durationDays" type="number" min="1" max="2147483647" required defaultValue={row.durationDays} /></label>
        <label className="grid gap-1">Prix en FCFA <input className={field} name="price" type="number" min="0" max="9999999999.99" step="0.01" required defaultValue={row.price} /></label>
      </> : <>
        {!editing && <label className="grid gap-1">Année <input className={field} name="year" type="number" min="2020" max="2100" required /></label>}
        <label className="grid gap-1">Titre <input className={field} name="title" required maxLength={200} defaultValue={row.title} /></label>
        <label className="grid gap-1">Date limite <input className={field} name="registrationDeadline" type="date" defaultValue={row.registrationDeadline} /></label>
      </>}
      <div className="flex gap-2">
        <button className={button} disabled={pending}>Enregistrer</button>
        <button className={field} type="button" disabled={pending} onClick={onCancel}>Annuler</button>
      </div>
    </form>
  );
}
