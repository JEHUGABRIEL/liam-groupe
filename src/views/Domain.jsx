"use client";
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useLang, langPath } from "../lib/langPath";
import { useDomain, useEvents, useNews } from "../hooks/useSiteData";
import GenericDomain from "./domains/GenericDomain";
import RestaurantDomain from "./domains/RestaurantDomain";
import FitnessDomain from "./domains/FitnessDomain";
import PageLoading from "../components/PageLoading";

export default function Domain() {
  const { slug } = useParams();
  const lang = useLang();
  const router = useRouter();
  const { data: domain, isLoading } = useDomain(slug);
  const { data: events = [] } = useEvents();
  const { data: news = [] } = useNews();

  useEffect(() => {
    if (!domain) return;
    const target = window.location.hash;
    if (target !== "#menu" && target !== "#formules") return;
    document.getElementById(target.slice(1))?.scrollIntoView({ behavior: "instant" });
  }, [domain]);

  if (isLoading) return <PageLoading />;

  if (!domain) {
    router.replace(langPath(lang, "/domaines"));
    return null;
  }

  switch (domain.slug) {
    case "ogab":
      return <RestaurantDomain domain={domain} events={events} news={news} />;
    case "g-fitness":
      return <FitnessDomain domain={domain} events={events} news={news} />;
    default:
      return <GenericDomain domain={domain} events={events} news={news} />;
  }
}
