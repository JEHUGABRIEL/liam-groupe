"use client";
import { useTranslation } from "react-i18next";
import { Link } from "../lib/navLink";
import { ArrowRight, ImageOff } from "lucide-react";
import { DomainIcon } from "./DomainIcon";
import { useLangPath } from "../lib/langPath";
import SafeImg from "./SafeImg";
import CoverCard from "./CoverCard";

export default function DomainCard({ domain, variant, coverImage }) {
  const { t } = useTranslation();
  const p = useLangPath();
  if (variant === "cover") {
    return (
      <CoverCard image={coverImage}>
        <p className="mb-1 text-sm font-semibold uppercase tracking-wide">{t("domains.data." + domain.slug + ".category", domain.category)}</p>
        <h3 className="font-heading text-xl font-bold">{t("domains.data." + domain.slug + ".name", domain.name)}</h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-white/90">{t("domains.data." + domain.slug + ".shortDescription", domain.shortDescription)}</p>
        <Link
          to={p("/domaines/" + domain.slug)}
          className="mt-3 inline-flex min-h-11 items-center gap-2 self-start font-semibold text-white hover:underline"
        >
          {t("common.discover")} <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </CoverCard>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-card overflow-hidden flex flex-col hover:lift transition-all duration-300 group">
      <div className="relative h-56 overflow-hidden">
        <SafeImg
          src={domain.cardImage}
          alt={t(`domains.data.${domain.slug}.name`, domain.name)}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          icon={ImageOff}
          retries={3}
        />
        <span className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white flex items-center justify-center text-brand-600 shadow">
          <DomainIcon icon={domain.icon} className="w-5 h-5" />
        </span>
      </div>
      <div className="p-6 flex flex-col flex-1">
        <h3 className="font-heading font-bold text-xl">{t(`domains.data.${domain.slug}.name`, domain.name)}</h3>
        <p className="text-brand-500 text-sm font-semibold tracking-wide uppercase mt-1 mb-3">
          {t(`domains.data.${domain.slug}.category`, domain.category)}
        </p>
        <p className="text-gray-500 leading-relaxed line-clamp-3">{t(`domains.data.${domain.slug}.shortDescription`, domain.shortDescription)}</p>
        <Link
          to={p(`/domaines/${domain.slug}`)}
          className="mt-auto inline-flex items-center gap-1.5 text-brand-600 font-semibold hover:gap-2.5 transition-all pt-4"
        >
          {t("common.discover")} <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
