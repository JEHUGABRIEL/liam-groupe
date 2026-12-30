import { useTranslation } from "react-i18next";

const bar = "rounded-full bg-gray-200 motion-safe:animate-pulse";

export default function HomeSkeleton({ variant }) {
  const { t } = useTranslation();

  if (variant === "domains") {
    return (
      <div role="status" data-skeleton={variant} className="px-4 sm:px-8 lg:px-12 2xl:px-16">
        <span className="sr-only">{t("common.loading")}</span>
        <div aria-hidden="true" className="mb-8 flex flex-wrap justify-center gap-2">
          {Array.from({ length: 6 }, (_, i) => <span key={i} className={bar + " h-11 w-24"} />)}
        </div>
        <div aria-hidden="true" className="flex min-h-[calc(100svh-5rem)] flex-col overflow-hidden rounded-[clamp(1rem,2.4vw,2rem)] bg-[#f8f5f1] md:flex-row lg:min-h-[calc(100svh-3.75rem)]">
          <div className="h-[40svh] bg-gray-200 motion-safe:animate-pulse md:h-auto md:w-1/2" />
          <div className="flex flex-1 flex-col justify-center gap-4 p-6 sm:p-10">
            <div className={bar + " h-3 w-24"} />
            <div className={bar + " h-9 w-2/3"} />
            <div className={bar + " h-3 w-full max-w-lg"} />
            <div className={bar + " h-3 w-4/5 max-w-md"} />
            <div className={bar + " mt-2 h-11 w-36"} />
          </div>
        </div>
      </div>
    );
  }

  const layout = {
    products: "grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3",
    events: "grid grid-cols-1 gap-7 md:grid-cols-3",
    news: "flex gap-4 overflow-hidden",
  }[variant];

  return (
    <div role="status" data-skeleton={variant}>
      <span className="sr-only">{t("common.loading")}</span>
      <div aria-hidden="true" className={layout}>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className={variant === "news"
            ? "min-h-[23rem] w-full shrink-0 rounded-2xl bg-gray-200 motion-safe:animate-pulse md:w-[calc(50%-0.5rem)] lg:min-h-[25rem] lg:w-0 lg:flex-1"
            : "overflow-hidden rounded-2xl bg-white"}>
            {variant !== "news" && (
              <>
                <div className={variant === "products"
                  ? "h-[22rem] bg-gray-200 motion-safe:animate-pulse"
                  : "h-48 bg-gray-200 motion-safe:animate-pulse"} />
                {variant === "events" && (
                  <div className="space-y-3 p-5">
                    <div className={bar + " h-3 w-20"} />
                    <div className={bar + " h-5 w-4/5"} />
                    <div className={bar + " h-3 w-2/3"} />
                  </div>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
