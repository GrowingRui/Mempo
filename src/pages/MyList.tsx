import { useDeferredValue, useEffect, useMemo, useState } from "react";
import Mascot from "../components/Mascot";
import ScreenHeader from "../components/ScreenHeader";
import { ImportDialog, PasteDialog, ShareDialog } from "../components/ShareList";
import WordRow from "../components/WordRow";
import { useT } from "../i18n";
import { inMyList, myListIds, toggleMyList } from "../lib/mylist";
import { norm, searchIndex, searchWords } from "../lib/search";
import { addToMyList, type SharedList } from "../lib/share";
import type { Progress, Word } from "../lib/types";
import { loadAllWords } from "../lib/words";

/** How many search results "Add a word" shows. */
const RESULTS = 6;

interface Props {
  progress: Progress;
  setProgress: (fn: (p: Progress) => Progress) => void;
  onPractise: () => void;
  onBack: () => void;
  /** A list from a shared link this page was opened with: asks before adding it. */
  incoming?: SharedList | null;
}

/** My list: the words the user starred (most recent first), a search to add more, and "Practise these". */
export default function MyList({ progress, setProgress, onPractise, onBack, incoming }: Props) {
  const t = useT();
  const [words, setWords] = useState<Word[]>();
  const [error, setError] = useState<string>();
  const [query, setQuery] = useState("");
  const q = norm(useDeferredValue(query).trim());
  const [dialog, setDialog] = useState<"share" | "paste" | null>(null);
  const [shared, setShared] = useState<SharedList | null>(incoming ?? null);
  const [added, setAdded] = useState(0);

  useEffect(() => {
    loadAllWords()
      .then((ws) => setWords([...ws].sort((a, b) => a.word.localeCompare(b.word))))
      .catch((e: Error) => setError(e.message));
  }, []);

  const index = useMemo(() => searchIndex(words ?? []), [words]);
  const byId = useMemo(() => new Map((words ?? []).map((w) => [w.id, w])), [words]);
  const results = q && words ? searchWords(words, index, q, progress.notes).slice(0, RESULTS) : [];
  const list = myListIds(progress)
    .map((id) => byId.get(id))
    .filter((w): w is Word => w !== undefined);

  const row = (w: Word) => (
    <WordRow
      key={w.id}
      word={w}
      card={progress.cards[w.id]}
      settings={progress.settings}
      star={{ starred: inMyList(progress, w.id), onToggle: () => setProgress((p) => toggleMyList(p, w.id)) }}
    />
  );

  return (
    <main className="flex flex-1 flex-col">
      <ScreenHeader title={t.myList.title} onBack={onBack}>
        {list.length > 0 && (
          <button
            type="button"
            onClick={() => setDialog("share")}
            className="press flex items-center gap-2 rounded-2xl border-2 border-line bg-card px-3.5 py-2 font-display font-bold [--depth:4px] hover:border-brand/40"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5" />
            </svg>
            {t.share.button}
          </button>
        )}
      </ScreenHeader>
      <p className="mt-3 font-medium text-muted">{t.myList.intro}</p>
      <button type="button" onClick={() => setDialog("paste")} className="mt-2 self-start text-sm font-bold text-brand-ink underline underline-offset-4">
        {t.share.open}
      </button>
      {added > 0 && (
        <p role="status" className="mt-3 rounded-2xl bg-brand-soft px-4 py-2.5 font-semibold text-brand-ink">
          {t.share.added(added)}
        </p>
      )}
      {dialog === "share" && <ShareDialog ids={list.map((w) => w.id)} onClose={() => setDialog(null)} />}
      {dialog === "paste" && (
        <PasteDialog
          onClose={() => setDialog(null)}
          onFound={(l) => {
            setDialog(null);
            setShared(l);
          }}
        />
      )}
      {shared && (
        <ImportDialog
          list={shared}
          byId={words ? byId : undefined}
          progress={progress}
          onClose={() => setShared(null)}
          onAdd={(ids) => {
            setProgress((p) => addToMyList(p, ids));
            setAdded(ids.length);
            setShared(null);
          }}
        />
      )}

      <section className="mt-5">
        <h2 className="font-display text-lg font-bold">{t.myList.add}</h2>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.myList.search}
          aria-label={t.myList.add}
          className="mt-2 w-full rounded-2xl border-2 border-line bg-card px-5 py-3 font-semibold outline-none placeholder:font-medium placeholder:text-muted focus:border-brand"
        />
        {q && words && (
          results.length === 0 ? (
            <p className="mt-3 text-center font-semibold text-muted">{t.myList.noMatch}</p>
          ) : (
            <ul className="mt-3 grid grid-cols-1 items-start gap-3 md:grid-cols-2">{results.map(row)}</ul>
          )
        )}
      </section>

      {error ? (
        <p className="mt-10 text-center text-dontknow">{error}</p>
      ) : !words ? (
        <p className="mt-10 text-center font-semibold text-muted">{t.common.loadingWords}</p>
      ) : list.length === 0 ? (
        <div className="mt-12 flex flex-col items-center text-center">
          <Mascot className="size-24" />
          <p className="mt-3 font-display text-2xl font-extrabold">{t.myList.emptyTitle}</p>
          <p className="mt-2 max-w-xs font-medium text-muted">{t.myList.empty}</p>
        </div>
      ) : (
        <>
          <p className="mt-7 text-sm font-semibold text-muted tabular-nums">{t.common.words(list.length)}</p>
          <ul className="mt-2 grid grid-cols-1 items-start gap-3 pb-28 md:grid-cols-2">{list.map(row)}</ul>
          <div className="pointer-events-none fixed inset-x-0 bottom-0 bg-gradient-to-t from-paper-2 via-paper-2/90 to-transparent pt-10 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:left-[88px] lg:left-60">
            <div className="pointer-events-auto mx-auto max-w-md px-5 md:max-w-sm">
              <button
                type="button"
                onClick={onPractise}
                className="press w-full rounded-3xl bg-brand py-4 font-display text-xl font-extrabold text-white [--depth:6px] [--edge:var(--color-brand-edge)] hover:bg-brand-dark"
              >
                {t.dontKnow.practise(list.length)}
              </button>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
