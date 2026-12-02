import { useEffect, useId, useMemo, type ReactNode } from "react";
import { encode } from "uqr";
import { useCloseOnBack } from "../lib/nav";

export const primaryButton = "press w-full rounded-2xl bg-brand py-3 font-display text-lg font-bold text-white [--edge:var(--color-brand-edge)] disabled:opacity-60";
export const secondaryButton = "press w-full rounded-2xl border-2 border-line bg-card py-3 font-display text-lg font-bold [--edge:var(--color-line-edge)] disabled:opacity-60";

/** A centred dialog with a title. Esc, a tap outside and the phone's Back button close it. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const id = useId();
  useCloseOnBack(onClose);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-deep/55 p-5" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-[28px] border-2 border-line bg-card p-6 text-center shadow-[0_8px_0_var(--color-line-edge)]"
      >
        <h2 id={id} className="font-display text-2xl font-extrabold">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

/** Black squares on white, always (also in dark mode): phone cameras read that best. */
export function QrCode({ text, label, className = "max-w-60" }: { text: string; label: string; className?: string }) {
  const { size, path } = useMemo(() => {
    const qr = encode(text, { ecc: "M", border: 2 });
    let d = "";
    qr.data.forEach((row, y) => row.forEach((dark, x) => dark && (d += `M${x} ${y}h1v1h-1z`)));
    return { size: qr.size, path: d };
  }, [text]);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges" className={`mx-auto mt-4 w-full rounded-2xl bg-white ${className}`}>
      <path d={path} fill="#000" />
    </svg>
  );
}
