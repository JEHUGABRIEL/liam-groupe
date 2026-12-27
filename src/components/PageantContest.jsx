"use client";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { apiRequest, jsonRequest } from "../lib/api/client.ts";
import { supabase } from "../lib/supabase.js";
import SafeImg from "./SafeImg";

const inputClass = "w-full border border-gray-300 rounded-lg px-3 py-2";
const currentPath = "/api/pageant/editions/current";
async function fetchEdition(path, signal) {
  try { return await apiRequest(path, { signal }); }
  catch (error) {
    if (error.code === "NO_OPEN_EDITION") return null;
    throw error;
  }
}

export default function PageantContest() {
  const edition = useQuery({queryKey: ["spring", "edition"], queryFn: ({signal}) => fetchEdition(currentPath, signal)});
  const contestants = useQuery({
    queryKey: ["spring", "contestants", edition.data?.id],
    enabled: Boolean(edition.data),
    queryFn: ({signal}) => fetchEdition(currentPath + "/contestants", signal),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [registration, setRegistration] = useState(null);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const { photo, ...fields } = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      let photoUrl;
      if (photo?.size) {
        const { path, token, uploadUrl, photoUrl: publicUrl } = await apiRequest("/api/pageant/photos/upload-url", jsonRequest("POST", {
          contentType: photo.type, size: photo.size,
        }));
        if (uploadUrl && publicUrl) {
          const upload = await fetch(uploadUrl, { method: "PUT", body: photo, headers: { "Content-Type": photo.type } });
          if (!upload.ok) throw new Error("La photo n’a pas pu être envoyée. Vérifiez le fichier puis réessayez.");
          photoUrl = publicUrl;
        } else {
          const bucket = supabase.storage.from("pageant-photos");
          const upload = await bucket.uploadToSignedUrl(path, token, photo, { contentType: photo.type });
          if (upload.error) throw new Error("La photo n’a pas pu être envoyée. Vérifiez le fichier puis réessayez.");
          photoUrl = bucket.getPublicUrl(path).data.publicUrl;
        }
      }
      setRegistration(await apiRequest("/api/pageant/register", jsonRequest("POST", { ...fields, photoUrl })));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  if (!edition.data) return <p id="candidature" className="px-6 py-8 text-center scroll-mt-24" role="status">
    {edition.error?.message ?? (edition.isPending ? "Chargement du concours…" : "Les inscriptions sont fermées.")}
  </p>;

  return <section id="candidature" className="px-6 py-12 bg-gray-50 scroll-mt-24"><div className="mx-auto max-w-4xl space-y-6">
    <h2 className="font-heading font-bold text-3xl">{edition.data.title}</h2>
    {edition.data.registrationDeadline && <p>Date limite : {edition.data.registrationDeadline}</p>}
    {registration ? <p role="status">Candidature enregistrée · Référence {registration.registrationId}</p> :
      <form onSubmit={submit} className="space-y-4">
        <fieldset disabled={busy} className="grid gap-3 md:grid-cols-2">
          <label>Nom complet <input name="fullName" required maxLength={200} className={inputClass} /></label>
          <label>E-mail (facultatif) <input type="email" name="email" maxLength={200} className={inputClass} /></label>
          <label>Téléphone <input type="tel" name="phone" required maxLength={21} className={inputClass} /></label>
          <label>Date de naissance <input type="date" name="birthDate" required className={inputClass} /></label>
          <label>Ville <input name="city" required maxLength={100} className={inputClass} /></label>
          <label>Photo (facultative) <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" className={inputClass} /></label>
          <label className="md:col-span-2">Motivation (facultative) <textarea name="motivation" maxLength={2000} className={inputClass} /></label>
        </fieldset>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button type="submit" disabled={busy} className="bg-brand-500 text-white px-5 py-3 rounded-xl font-semibold">
          {busy ? "Envoi…" : "Envoyer ma candidature"}
        </button>
      </form>}
    {contestants.error && <p role="alert">{contestants.error.message}</p>}
    {contestants.data?.length > 0 && <div>
      <h3 className="font-heading font-bold text-xl mb-4">Candidates retenues</h3>
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">{contestants.data.map((candidate, index) =>
        <article key={candidate.fullName + "-" + index} className="bg-white rounded-xl overflow-hidden border">
          {candidate.photoUrl && <SafeImg src={candidate.photoUrl} alt={candidate.fullName} className="w-full aspect-square object-cover" />}
          <div className="p-4"><h4 className="font-bold">{candidate.fullName}</h4><p>{candidate.city}</p>
            {candidate.motivation && <p className="text-sm text-gray-600">{candidate.motivation}</p>}</div>
        </article>)}</div>
    </div>}
  </div></section>;
}
