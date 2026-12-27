import { useEffect, useRef } from "react";

export default function useScrollReveal({
  animation = "animate-fade-up",
  threshold = 0.1,
  rootMargin = "0px 0px -40px 0px",
  once = true,
} = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    function revealChildren() {
      el.querySelectorAll(".reveal").forEach(child => child.classList.add(animation));
    }

    // Sections can receive their cards after the first intersection.
    const contentObserver = new MutationObserver(revealChildren);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;

        el.classList.add(animation);
        revealChildren();
        contentObserver.observe(el, { childList: true, subtree: true });
        if (once) observer.unobserve(el);
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      contentObserver.disconnect();
    };
  }, [animation, threshold, rootMargin, once]);

  return ref;
}
