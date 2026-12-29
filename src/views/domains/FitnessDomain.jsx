"use client";
import { useState, useMemo, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "../../lib/navLink";
import { ImageOff, ImageIcon, Calendar, Check, Dumbbell, ArrowRight, UserPlus, ShoppingBag } from "lucide-react";
import { FacebookIcon, InstagramIcon, XIcon } from "../../components/SocialIcons";
import { useTranslation } from "react-i18next";
import EventCard from "../../components/EventCard";
import ProductCard from "../../components/ProductCard";
import SafeImg from "../../components/SafeImg";
import GalleryLightbox from "../../components/GalleryLightbox";
import HeroSlider from "../../components/HeroSlider";
import { formatFitnessPrice } from "../../lib/fitnessPrice.js";
import FitnessSubscriptionDialog from "./FitnessSubscriptionDialog.jsx";
import { apiRequest } from "../../lib/api/client.ts";
import { supabase } from "../../lib/supabase.js";
import { customerSession, usesNeonPoc } from "../../lib/neonPocAuth.js";
import { useProducts } from "../../hooks/useCatalog";
import { useLangPath } from "../../lib/langPath";
import useScrollReveal from "../../hooks/useScrollReveal";
export default function FitnessDomain({ domain, events }) {
  const { t } = useTranslation();
  const p = useLangPath();
  const { data: gfitnessProducts = [] } = useProducts();
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [programIdx, setProgramIdx] = useState(0);
  const [programPaused, setProgramPaused] = useState(false);
  const [plans, setPlans] = useState(null);
  const [plansFailed, setPlansFailed] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [myPlan, setMyPlan] = useState(null);
  const [myPlanError, setMyPlanError] = useState("");
  const [subscriptionVersion, setSubscriptionVersion] = useState(0);
  const programsRef = useScrollReveal();
  const pricingRef = useScrollReveal();
  const galleryRef = useScrollReveal();
  const productsRef = useScrollReveal();
  const weekRef = useScrollReveal();
  const [galleryImageIdx, setGalleryImageIdx] = useState(0);
  const [galleryPaused, setGalleryPaused] = useState(false);

  
  useEffect(() => {
    const controller = new AbortController();
    async function loadPlans() {
      try {
        const result = await apiRequest("/api/fitness/plans", { signal: controller.signal });
        if (!Array.isArray(result)) throw new Error("Réponse inattendue");
        setPlans(result);
      } catch {
        if (!controller.signal.aborted) setPlansFailed(true);
      }
    }
    loadPlans();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (domain.programs.length <= 1 || programPaused) return;
    const id = setInterval(() => {
      setProgramIdx((prev) => (prev + 1) % domain.programs.length);
    }, 6000);
    return () => clearInterval(id);
  }, [domain.programs.length, programPaused]);

  
  useEffect(() => {
    if (domain.gallery.length <= 1 || galleryPaused) return;
    const id = setInterval(() => {
      setGalleryImageIdx((prev) => (prev + 1) % domain.gallery.length);
    }, 4500);
    return () => clearInterval(id);
  }, [domain.gallery, galleryPaused]);

  useEffect(() => {
    if (usesNeonPoc) {
      let active = true;
      customerSession().then(session => {
        if (active) setSessionId(session?.user.id ?? null);
      }).catch(() => {});
      return () => { active = false; };
    }
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSessionId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setMyPlan(null);
    setMyPlanError("");
    if (!sessionId) return;
    const controller = new AbortController();
    apiRequest("/api/fitness/subscriptions/my", {requireAuth: true, signal: controller.signal})
      .then((subscription) => { if (!controller.signal.aborted) setMyPlan(subscription); })
      .catch((error) => {
        if (!controller.signal.aborted && error.code !== "NO_ACTIVE_SUBSCRIPTION") setMyPlanError(error.message);
      });
    return () => controller.abort();
  }, [sessionId, subscriptionVersion]);

  useEffect(() => {
    if (!sessionId || !plans) return;
    const url = new URL(window.location.href);
    const planId = url.searchParams.get("plan");
    if (!planId) return;
    url.searchParams.delete("plan");
    window.history.replaceState(window.history.state, "", url);
    setSelectedPlan(plans.find((plan) => String(plan.id) === planId) ?? null);
  }, [sessionId, plans]);

  async function openSubscription(plan) {
    if (!(await customerSession())) {
      const back = new URL(window.location.href);
      back.searchParams.set("plan", plan.id);
      window.location.assign("/login?next=" + encodeURIComponent(back.pathname + back.search));
      return;
    }
    setSelectedPlan(plan);
  }

  const currentProgram = domain.programs?.[programIdx];

  const domainEvents = events.filter((e) => e.category?.toLowerCase() === domain.name?.toLowerCase());

  const SLIDE_TEXTS = [
    {
      title: "G-FITNESS",
      description: "Une salle de fitness moderne au cœur de Bangui. Cours collectifs, coaching personnalisé et musculation, ouverte à tous.",
    },
    {
      title: "Zumba, Step & Yoga",
      description: "Des séances dynamiques pour tous les niveaux, plusieurs fois par semaine. Viens bouger avec nous !",
    },
    {
      title: "Coachs certifiés",
      description: "Un suivi personnalisé pour atteindre tes objectifs, avec nos coachs professionnels et passionnés.",
    },
    {
      title: "Plateau complet",
      description: "Matériel moderne, haltères, machines guidées. Accès libre 6 jours sur 7 dans une ambiance motivante.",
    },
  ];

  const gymSlides = useMemo(() => {
    const imgs = domain.gallery.length > 0 ? domain.gallery : [domain.heroImage];
    return imgs.map((img, i) => ({
      image: img,
      width: 1920,
      height: 700,
      ...SLIDE_TEXTS[i % SLIDE_TEXTS.length],
    }));
  }, [domain]);

  return (
    <div className="font-body bg-white">

      <HeroSlider
        slides={gymSlides}
        heightClass="h-screen"
        defaultBg={{ type: "gradient", value: "from-ink/80 via-ink/60 to-ink/20" }}
      />

      
      <section className="py-16 px-6 bg-white" ref={programsRef}>
        <div className="max-w-6xl mx-auto">
          <div className="mb-14 text-center reveal">
            <span className="text-brand-500 text-xs font-bold tracking-[0.3em] uppercase">Nos activités</span>
            <h2 className="font-body font-bold uppercase text-4xl text-ink mt-3 tracking-tight">Ce que tu peux faire ici</h2>
          </div>

          <div
            className="relative h-[440px] md:h-[500px] rounded-2xl overflow-hidden shadow-xl reveal group"
            onMouseEnter={() => setProgramPaused(true)}
            onMouseLeave={() => setProgramPaused(false)}
          >
            <AnimatePresence initial={false}>
              {currentProgram && (
                <motion.div
                  key={programIdx}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: "easeInOut" }}
                  className="absolute inset-0"
                >
                  
                  <img
                    src={(domain.gallery?.length > 0 ? domain.gallery : [domain.heroImage])[programIdx % (domain.gallery?.length || 1)]}
                    alt={currentProgram.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />

                  
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/50 to-ink/10" />

                  
                  <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12 z-10">
                    <p className="text-brand-400 text-xs font-bold tracking-[0.25em] uppercase">
                      Activité {String(programIdx + 1).padStart(2, "0")}
                    </p>
                    <h3 className="text-white font-heading font-bold text-3xl md:text-4xl lg:text-5xl mt-2 leading-tight uppercase">
                      {currentProgram.title}
                    </h3>
                    <p className="text-white/70 mt-4 max-w-xl leading-relaxed line-clamp-2">
                      {currentProgram.description}
                    </p>
                    <div className="inline-flex items-center gap-2 mt-6 px-7 py-3.5 bg-white text-ink font-semibold rounded-full pointer-events-none opacity-90">
                      Découvrir
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>

                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>
      </section>

      
      {gfitnessProducts.length > 0 && (
        <section className="py-16 px-6 bg-white" ref={productsRef}>
          <div className="max-w-6xl mx-auto">
            <div className="mb-14 text-center reveal">
              <span className="text-brand-500 text-xs font-bold tracking-[0.3em] uppercase">
                <ShoppingBag className="w-3.5 h-3.5 inline-block mr-1.5" />
                Nos produits
              </span>
              <h2 className="font-body font-bold uppercase text-4xl text-ink mt-3 tracking-tight">
                La boutique G-Fitness
              </h2>
              <p className="text-gray-500 text-sm mt-3 max-w-lg mx-auto">
                Sacs, accessoires et goodies aux couleurs de G-Fitness
              </p>
            </div>
            <div className="grid gap-7 stagger-children max-w-4xl mx-auto grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {gfitnessProducts.map((product) => (
                <div key={product.slug} className="reveal">
                  <Link
                    to={p(`/boutique/${product.slug}`)}
                    className="block no-underline"
                  >
                    <ProductCard product={product} linkTo={p(`/boutique/${product.slug}`)} />
                  </Link>
                </div>
              ))}
            </div>
            <div className="text-center mt-10 reveal">
              <Link
                to={p("/boutique")}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border-2 border-brand-500 text-brand-600 hover:bg-brand-500 hover:text-white font-semibold transition-all"
              >
                <ShoppingBag className="w-4 h-4" />
                Voir toute la boutique
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      
      {domain.trainers && (
        <section className="py-16 px-6 bg-gray-50">
          <div className="max-w-6xl mx-auto">
            <div className="mb-14">
              <span className="text-brand-500 text-xs font-bold tracking-[0.3em] uppercase">L&apos;équipe</span>
              <h2 className="font-body font-bold uppercase text-4xl text-ink mt-3 tracking-tight">Tes coachs</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {domain.trainers.map((c, i) => {
                const socialLinks = c.social || {};
                const socialItems = [
                  { key: "facebook", Icon: FacebookIcon, href: socialLinks.facebook },
                  { key: "instagram", Icon: InstagramIcon, href: socialLinks.instagram },
                  { key: "x", Icon: XIcon, href: socialLinks.x },
                ].filter((s) => s.href);

                return (
                  <div
                    key={c.name}
                    className="group relative bg-white rounded-2xl border border-gray-100 shadow-card overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-500"
                  >
                    
                    <div className="relative h-80 overflow-hidden">
                      <SafeImg
                        src={c.image}
                        alt={c.name}
                        className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-105 grayscale group-hover:grayscale-0"
                        icon={ImageOff}
                      />
                      
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                      
                      <span className="absolute top-4 right-4 font-body font-bold text-5xl text-white/10 group-hover:text-white/20 transition-colors duration-300">
                        {String(i + 1).padStart(2, "0")}
                      </span>

                      
                      {socialItems.length > 0 && (
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 opacity-0 group-hover:opacity-100                      translate-y-4 group-hover:translate-y-0 transition-all duration-300">
                          {socialItems.map(({ key, Icon, href }) => (
                            <a
                              key={key}
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={key}
                              className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center text-white hover:bg-brand-500 hover:border-brand-500 transition-all duration-200 shadow-lg"
                            >
                              <Icon className="w-4 h-4" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    
                    <div className="p-5">
                      <h3 className="font-heading font-bold text-lg text-ink group-hover:text-brand-600 transition-colors">{c.name}</h3>
                      <p className="text-brand-500 text-sm font-semibold mt-1">{c.specialty}</p>

                      
                      {socialItems.length > 0 && (
                        <div className="flex items-center gap-2.5 pt-4 mt-4 border-t border-gray-100">
                          {socialItems.map(({ key, Icon, href }) => (
                            <a
                              key={key}
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={key}
                              className="w-9 h-9 rounded-lg border border-gray-200 bg-white flex items-center justify-center text-gray-400 hover:text-brand-500 hover:border-brand-200 hover:bg-brand-50/50 transition-all duration-200"
                            >
                              <Icon className="w-4 h-4" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      
      <section id="formules" className="scroll-mt-24 py-16 px-6 bg-gray-50" ref={pricingRef}>
        <div className="max-w-6xl mx-auto">
          <div className="mb-14 text-center reveal">
            <span className="text-brand-500 text-xs font-bold tracking-[0.3em] uppercase">Tarifs</span>
            <h2 className="font-body font-bold uppercase text-4xl text-ink mt-3 tracking-tight">Rejoins la salle</h2>
            <p className="text-gray-500 text-sm mt-3">Choisis ta formule d&apos;abonnement GFitness.</p>
          </div>
          {myPlan && <p role="status" className="mb-6 text-center">Abonnement actif : {myPlan.planName} · jusqu’au {myPlan.endDate}</p>}
          {myPlanError && <p role="alert" className="mb-6 text-center text-red-700">{myPlanError}</p>}
          {plansFailed && <p role="alert" className="text-center text-gray-600">Les formules sont indisponibles pour le moment. Réessaie plus tard.</p>}
          {!plansFailed && plans === null && <p role="status" className="text-center text-gray-600">Chargement des formules…</p>}
          {plans?.length === 0 && <p className="text-center text-gray-600">Aucune formule disponible actuellement.</p>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {plans?.map((plan) => (
              <div key={plan.id} className="flex flex-col p-8 rounded-2xl bg-white border border-gray-200 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                <h3 className="font-heading font-bold text-lg text-ink">{plan.name}</h3>
                <p className="mt-4 font-body font-bold text-4xl tracking-tight text-brand-500">{formatFitnessPrice(plan.price)}</p>
                <p className="mt-1 text-sm text-gray-500">{plan.durationDays} jours</p>
                <p className="mt-4 mb-6 text-sm text-gray-600 flex-1">{plan.description}</p>
                <button
                  type="button"
                  onClick={() => openSubscription(plan)}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-sm uppercase tracking-wide bg-brand-500 text-white hover:bg-brand-600 transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  Souscrire
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {selectedPlan && <FitnessSubscriptionDialog plan={selectedPlan} onClose={() => setSelectedPlan(null)} onSubscribed={() => setSubscriptionVersion((value) => value + 1)} />}

      <section className="py-16 px-8 bg-white" ref={weekRef}>
        <div className="max-w-6xl mx-auto">
          <div className="mb-14 reveal">
            <span className="text-brand-500 text-xs font-bold tracking-[0.3em] uppercase">{t('domain.week.eyebrow')}</span>
            <h2 className="font-body font-bold uppercase text-4xl text-ink mt-3 tracking-tight">{t('domain.week.title', { domain: domain.name })}</h2>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-5">
              <Calendar className="w-5 h-5 text-brand-500" />
              <h3 className="font-heading font-bold text-lg text-ink">{t('events.title')}</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {domainEvents.slice(0, 3).map((e) => <EventCard key={e.slug} event={e} />)}
              
              <EventCard
                event={{
                  slug: "marathon-gfit",
                  title: "Marathon de la Forme",
                  description: "Course solidaire de 10 km à travers Bangui. Inscription ouverte à tous les niveaux. Médailles et lots à gagner !",
                  date: "15 Août 2026",
                  location: "Bangui — Départ Place de la République",
                  image: "/images/g_fitness/711744946_1616380387160947_5725491531577466523_n.jpg",
                  category: "G-Fitness",
                  status: "a_venir",
                }}
              />
              <EventCard
                event={{
                  slug: "open-house-gfit",
                  title: "Portes Ouvertes — G-Fitness",
                  description: "Viens essayer gratuitement tous nos cours et découvrir la salle. Coaching offert et cadeaux de bienvenue pour les nouveaux membres.",
                  date: "5 Septembre 2026",
                  location: "G-Fitness — Bangui",
                  image: "/images/g_fitness/714981358_1616380930494226_1829822373555974905_n.jpg",
                  category: "G-Fitness",
                  status: "a_venir",
                }}
              />
            </div>
          </div>
        </div>
      </section>

      
      <section className="py-16 px-6 bg-gray-50" ref={galleryRef}>
        <div className="max-w-6xl mx-auto">
          <div className="mb-14 text-center reveal">
            <span className="text-brand-500 text-xs font-bold tracking-[0.3em] uppercase">Dans la salle</span>
            <h2 className="font-body font-bold uppercase text-4xl text-ink mt-3 tracking-tight">Galerie</h2>
          </div>
          {domain.gallery.length > 0 && (
            <div
              className="relative overflow-hidden rounded-2xl h-[420px] md:h-[520px] group"
              onMouseEnter={() => setGalleryPaused(true)}
              onMouseLeave={() => setGalleryPaused(false)}
            >
              <AnimatePresence initial={false}>
                <motion.div
                  key={galleryImageIdx}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 cursor-pointer"
                  onClick={() => setLightboxIndex(galleryImageIdx)}
                >
                  <SafeImg
                    src={domain.gallery[galleryImageIdx]}
                    alt={`${domain.name} ${galleryImageIdx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                      <span className="inline-flex items-center gap-2 bg-white/90 text-gray-900 text-sm font-semibold px-4 py-2 rounded-full shadow-lg">
                        <ImageIcon className="w-4 h-4" />
                        Agrandir
                      </span>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

            </div>
          )}
          {domain.gallery.length === 0 && (
            <div className="text-center py-16 text-gray-400">
              <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p className="text-gray-500 font-medium">Aucune image pour le moment</p>
              <p className="text-sm mt-1">Les photos seront bientôt disponibles</p>
            </div>
          )}
        </div>
      </section>

      {lightboxIndex !== null && (
        <GalleryLightbox images={domain.gallery} initialIndex={lightboxIndex} onClose={() => setLightboxIndex(null)} />
      )}

      
      <section className="relative bg-brand-500 py-20 px-8 overflow-hidden">
        <div className="relative max-w-3xl mx-auto text-center">
          <h2 className="font-heading font-bold text-4xl md:text-5xl text-white leading-tight">
            Prêt à passer à l&apos;action ?
          </h2>
          <p className="text-white/80 mt-4 mb-8 max-w-lg mx-auto leading-relaxed">
            Rejoins G-Fitness dès aujourd&apos;hui et transforme ta vie par le sport.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href="/contact"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-white text-brand-600 font-bold uppercase tracking-wide hover:bg-white/90 transition-all"
            >
              Nous contacter
            </a>
            <a
              href="tel:+23676030303"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full border-2 border-white/40 text-white font-bold uppercase tracking-wide hover:bg-white/10 transition-all"
            >
              Nous appeler
            </a>
          </div>
        </div>
      </section>

      
    </div>
  );
}


