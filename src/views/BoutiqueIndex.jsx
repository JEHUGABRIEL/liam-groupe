"use client";
import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { useTranslation } from "react-i18next";
import SectionHeading from "../components/SectionHeading";
import ProductCard from "../components/ProductCard";
import HeroSlider from "../components/HeroSlider";
import { useProducts } from "../hooks/useCatalog";
import { useLangPath } from "../lib/langPath";
import useScrollReveal from "../hooks/useScrollReveal";

const heroImages = [
  "/images/Nos_produits/t_shirts/746808012_1658220739643578_7025465706451563490_n.jpg",
  "/images/Nos_produits/749354955_1658208996311419_3819724823827381595_n.jpg",
  "/images/Nos_produits/sacs/749652135_1658209169644735_5658764887506984283_n.jpg",
  "/images/Nos_produits/t_shirts/749354944_1658208942978091_7351098969532136844_n.jpg",
];

export default function BoutiqueIndex() {
  const { t } = useTranslation();
  const p = useLangPath();
  const { data: staticProducts = [], error } = useProducts();
  const sectionRef = useScrollReveal();
  const [activeCategory, setActiveCategory] = useState(null);

  const categories = [...new Set(staticProducts.map((p) => p.category))];
  const filtered = activeCategory
    ? staticProducts.filter((p) => p.category === activeCategory)
    : staticProducts;

  return (
    <div className="font-body">

      
      <HeroSlider
        slides={(() => {
          const raw = t('boutique.hero.slides', { returnObjects: true });
          return Array.isArray(raw) ? raw.map((slide, index) => ({
            ...slide,
            image: heroImages[index % heroImages.length],
          })) : [];
        })()}
        preloadSeed="boutique-hero"
        defaultBg={{ type: "gradient", value: "from-brand-800/60 via-ink/80 to-ink" }}
      />

      
      <section className="py-16 px-6" ref={sectionRef}>
        <div className="max-w-7xl mx-auto">
          <div className="reveal">
            <SectionHeading
              icon={ShoppingBag}
              eyebrow={t('boutique.eyebrow')}
              variant="brand"
              title={t('boutique.title')}
              description={t('boutique.description')}
            />
          </div>

          
          <div className="flex flex-wrap items-center justify-center gap-3 mb-12 reveal">
            <button
              onClick={() => setActiveCategory(null)}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${
                activeCategory === null
                  ? "bg-brand-500 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {t('common.all', 'Tous')}
            </button>
            {error && <p role="alert">{error.message}</p>}
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${
                  activeCategory === cat
                    ? "bg-brand-500 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 stagger-children">
              {filtered.map((product) => (
                <div key={product.slug} className="reveal">
                  <ProductCard product={product} linkTo={p("/boutique/" + product.slug)} cover />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 text-gray-400 reveal">
              <p className="text-gray-500 font-medium">{t('boutique.empty')}</p>
              <p className="text-sm mt-1">{t('boutique.emptyText')}</p>
            </div>
          )}
        </div>
      </section>

    </div>
  );
}
