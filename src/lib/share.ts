// "Share this list": My list as a link, e.g. https://mempo.vercel.app/?list=abolish.adaptation.break-down&name=Unit%205
// The word ids travel inside the link, so no server and no account are needed. Opening the link shows the
// words and asks before adding them to My list there. Only ids go: no progress, notes or anything personal.
import { toDay } from "./date";
import type { Progress } from "./types";

const LIST = "list";
const NAME = "name";
const SEP = ".";
/** Word ids are lowercase letters and hyphens ("break-down"); anything else is dropped. */
const ID = /^[a-z][a-z-]{0,39}$/;

/** Most words in one link: longer links make QR codes too dense for a phone camera. */
export const MAX_SHARE = 100;
/** Most words read from a link (a hand-made one could be longer than ours). */
const MAX_READ = 500;
export const MAX_NAME = 40;

export interface SharedList {
  ids: string[];
  name: string;
}

export const cleanName = (name: string) => name.replace(/\s+/g, " ").trim().slice(0, MAX_NAME);

/** The link for these words (at most MAX_SHARE, the first ones) and an optional list name. */
export function shareLink(ids: string[], name = "", origin = location.origin): string {
  const params = new URLSearchParams();
  params.set(LIST, ids.slice(0, MAX_SHARE).join(SEP));
  const n = cleanName(name);
  if (n) params.set(NAME, n);
  // URLSearchParams writes spaces as "+"; %20 reads the same and looks less odd in a message.
  return `${origin}/?${params.toString().replace(/\+/g, "%20")}`;
}

function fromParams(params: URLSearchParams): SharedList | null {
  const raw = params.get(LIST);
  if (raw === null) return null;
  const ids = [...new Set(raw.toLowerCase().split(SEP).map((s) => s.trim()).filter((s) => ID.test(s)))].slice(0, MAX_READ);
  return ids.length ? { ids, name: cleanName(params.get(NAME) ?? "") } : null;
}

/** A shared list from text the user pasted: the whole link, or only the part after "?". Null if there's none. */
export function parseShared(text: string): SharedList | null {
  const s = text.trim();
  if (!s) return null;
  try {
    return fromParams(new URL(s).searchParams);
  } catch {
    // Not a full URL: "?list=…", "list=…", or a link without "https://".
    const q = s.includes("?") ? s.slice(s.indexOf("?") + 1) : s;
    return fromParams(new URLSearchParams(q));
  }
}

/** The list in this page's address (opened from a shared link), removed from the address so a reload doesn't ask again. */
export function takeListFromUrl(): SharedList | null {
  const url = new URL(location.href);
  if (!url.searchParams.has(LIST)) return null;
  const list = fromParams(url.searchParams);
  url.searchParams.delete(LIST);
  url.searchParams.delete(NAME);
  history.replaceState(history.state, "", url.pathname + url.search + url.hash);
  return list;
}

/**
 * Adds the words to My list (those not on it yet), keeping the shared order at the top of the list:
 * My list shows the newest first, so they go in from last to first.
 */
export function addToMyList(p: Progress, ids: string[], today = toDay()): Progress {
  const myList = { ...p.myList };
  for (const id of [...ids].reverse()) if (!(id in myList)) myList[id] = today;
  return { ...p, myList };
}
