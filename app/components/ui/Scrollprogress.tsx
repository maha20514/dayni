"use client";

import { useEffect, useRef } from "react";

/** Thin reading-progress bar pinned to the top. Mirrors automatically in RTL. */
export default function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const p = max > 0 ? h.scrollTop / max : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 z-[70] h-[3px] print:hidden"
      style={{ top: "env(safe-area-inset-top)" }}
    >
      <div
        ref={bar}
        className="h-full origin-left rtl:origin-right bg-gradient-to-l from-blue-600 to-emerald-500"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}