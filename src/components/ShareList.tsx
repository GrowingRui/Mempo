// My list → "Share": a link and QR code with the words. Opening such a link (or pasting it) asks before
// adding the words to My list. Logic in src/lib/share.ts.
import { useState } from "react";
import { useT } from "../i18n";
import { cleanName, MAX_NAME, MAX_SHARE, parseShared, shareLink, type SharedList } from "../lib/share";
import type { Progress, Word } from "../lib/types";
import { Dialog, primaryButton, QrCode, secondaryButton } from "./Dialog";

/** Words shown by name in the "Add these words?" dialog; the rest are "+N more". */
const PREVIEW = 12;
/** Longer links make a QR code too dense for a phone camera to read off a screen (about 50 words). */
const QR_MAX = 600;

export function ShareDialog({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const t = useT();
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);
  const link = shareLink(ids, name);
  const n = Math.min(ids.length, MAX_SHARE);
  const canShare = typeof navigator.share === "function";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard (old browser, or not allowed): the link is on screen to copy by hand.
    }
  };
  const share = () => {
    const title = cleanName(name) || t.share.defaultName;
    navigator.share({ title, text: t.share.message(title, n), url: link }).catch(() => {}); // cancelled: nothing to do
  };

  return (
    <Dialog title={t.share.title} onClose={onClose}>
      <p className="mt-2 text-muted">{t.share.intro(n)}</p>
      {ids.length > MAX_SHARE && <p className="mt-2 text-sm font-semibold text-muted">{t.share.tooMany(MAX_SHARE)}</p>}
      <label className="mt-4 block text-left">
        <span className="text-sm font-bold">{t.share.name}</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={MAX_NAME}
          placeholder={t.share.namePlaceholder}
          className="mt-1 w-full rounded-2xl border-2 border-line bg-card px-4 py-2.5 font-semibold placeholder:font-medium placeholder:text-muted focus-visible:border-brand focus-visible:outline-none"
        />
      </label>
      {link.length <= QR_MAX ? (
        <>
          <QrCode text={link} label={t.share.qrLabel} className={link.length > 300 ? "max-w-60" : "max-w-48"} />
          <p className="mt-3 text-sm font-semibold text-muted">{t.share.scan}</p>
        </>
      ) : (
        <p className="mt-4 rounded-2xl bg-brand-soft px-4 py-3 text-sm font-semibold text-brand-ink">{t.share.noQr}</p>
      )}
      <div className="mt-5 flex flex-col gap-3">
        {canShare && (
          <button type="button" onClick={share} className={primaryButton}>
            {t.share.shareVia}
          </button>
        )}
        <button type="button" onClick={() => void copy()} className={canShare ? secondaryButton : primaryButton} aria-live="polite">
          {copied ? t.share.copied : t.share.copy}
        </button>
        <button type="button" onClick={onClose} className={secondaryButton}>
          {t.common.done}
        </button>
      </div>
      <p className="mt-4 text-xs font-semibold text-muted">{t.share.iphoneNote}</p>
    </Dialog>
  );
}

/** "Open a shared list": paste a link (needed in the installed iPhone app, where the camera opens Safari instead). */
export function PasteDialog({ onClose, onFound }: { onClose: () => void; onFound: (list: SharedList) => void }) {
  const t = useT();
  const [text, setText] = useState("");
  const [error, setError] = useState(false);
  return (
    <Dialog title={t.share.open} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const list = parseShared(text);
          if (list) onFound(list);
          else setError(true);
        }}
      >
        <p className="mt-2 text-muted">{t.share.pasteIntro}</p>
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(false);
          }}
          autoFocus
          aria-label={t.share.pasteAria}
          placeholder="mempo.vercel.app/?list=…"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          className="mt-4 w-full rounded-2xl border-2 border-line bg-card px-4 py-3 font-semibold placeholder:font-medium placeholder:text-muted/70 focus-visible:border-brand focus-visible:outline-none"
        />
        {error && (
          <p role="alert" className="mt-2 text-sm font-semibold text-dontknow-ink">
            {t.share.badLink}
          </p>
        )}
        <div className="mt-6 flex flex-col gap-3">
          <button type="submit" disabled={!text.trim()} className={primaryButton}>
            {t.share.showWords}
          </button>
          <button type="button" onClick={onClose} className={secondaryButton}>
            {t.common.cancel}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/** "Add these words to My list?" for a list from a link. `byId` is undefined while the words load. */
export function ImportDialog({
  list,
  byId,
  progress,
  onAdd,
  onClose,
}: {
  list: SharedList;
  byId: Map<string, Word> | undefined;
  progress: Progress;
  onAdd: (ids: string[]) => void;
  onClose: () => void;
}) {
  const t = useT();
  const known = byId ? list.ids.filter((id) => byId.has(id)) : [];
  const fresh = known.filter((id) => !(id in progress.myList));
  const already = known.length - fresh.length;
  const unknown = list.ids.length - known.length;
  const shown = known.slice(0, PREVIEW);

  return (
    <Dialog title={list.name || t.share.defaultName} onClose={onClose}>
      {!byId ? (
        <p role="status" className="mt-4 py-10 font-semibold text-muted">
          {t.common.loadingWords}
        </p>
      ) : known.length === 0 ? (
        <p className="mt-4 font-semibold text-muted">{t.share.noneKnown}</p>
      ) : (
        <>
          <p className="mt-2 text-muted">{t.share.getIntro(known.length)}</p>
          <ul className="mt-4 flex flex-wrap justify-center gap-2">
            {shown.map((id) => (
              <li
                key={id}
                className={`rounded-full border-2 px-3 py-1 font-semibold ${id in progress.myList ? "border-line text-muted" : "border-brand/30 bg-brand-soft text-brand-ink"}`}
              >
                {byId.get(id)!.word}
              </li>
            ))}
            {known.length > PREVIEW && <li className="px-1 py-1 font-semibold text-muted">{t.share.more(known.length - PREVIEW)}</li>}
          </ul>
          {already > 0 && fresh.length > 0 && <p className="mt-3 text-sm font-semibold text-muted">{t.share.already(already)}</p>}
          {fresh.length === 0 && <p className="mt-3 text-sm font-semibold text-muted">{t.share.allThere(known.length)}</p>}
        </>
      )}
      {byId && unknown > 0 && known.length > 0 && <p className="mt-2 text-xs font-semibold text-muted">{t.share.unknown(unknown)}</p>}
      <div className="mt-6 flex flex-col gap-3">
        {fresh.length > 0 && (
          <button type="button" autoFocus onClick={() => onAdd(fresh)} className={primaryButton}>
            {t.share.add(fresh.length)}
          </button>
        )}
        <button type="button" onClick={onClose} className={fresh.length > 0 ? secondaryButton : primaryButton}>
          {fresh.length > 0 ? t.share.notNow : t.common.close}
        </button>
      </div>
    </Dialog>
  );
}
