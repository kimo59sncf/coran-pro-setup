import { normalize } from "./quran";

/** Pure, browser-safe alignment of a spoken transcript against verse words (Tarteel-like). */
/** "optional": basmala word the user chose not to recite; never counted as a mistake. */
export type WordStatus = "pending" | "optional" | "correct" | "close" | "wrong" | "missed";
export type WordResult = { word: string; status: WordStatus; heard?: string | undefined; /** Index of the matched heard word. */ at?: number };

// Arabic-only normalisation: diacritics, tatweel, hamza, letter forms; also drop Quranic stop marks.
export const normWord = (w: string) =>
  normalize(w).replace(/[^\u0622-\u064A0-9a-z]/g, "").replace(/^ال/, "");

export const splitWords = (t: string) => t.split(/\s+/).filter((w) => normWord(w).length > 0);

function lev(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[]);
  for (let j = 1; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length]![b.length]!;
}

/**
 * The mushaf uses Uthmani spelling while speech engines return standard spelling
 * (ٱلْعَٰلَمِينَ → العالمين, ٱلصَّلَوٰةَ → الصلاة, ٱلَّيْلِ → الليل). Small letters are sometimes
 * written out and sometimes not, so each expected word accepts every derived spelling.
 * Used for comparison only: the displayed Quran text is never altered.
 */
const SPELLINGS: [RegExp, string][][] = [
  [[/\u0670/g, "ا"]],
  [[/[\u0648\u0649]\u064E?\u0670/g, "ا"], [/\u0670/g, "ا"]],
];
const OPTIONAL_SPELLINGS: [RegExp, string][] = [
  [/\u0671\u0644[\u064B-\u0650]*\u0651/, "الل"],
  [/\u0627\u06DF/g, ""],
  [/\u06E6|\u06E7/g, "ي"],
  [/\u06E5/g, "و"],
  [/\u0640(?:[\u064B-\u0652]|\u06ED|\u06E2)*\u0654/g, "ي"],
];
const formsCache = new Map<string, string[]>();
function spokenForms(word: string): string[] {
  const hit = formsCache.get(word);
  if (hit) return hit;
  let forms = [word, ...SPELLINGS.map((rules) => rules.reduce((w, [re, to]) => w.replace(re, to), word))];
  for (const [re, to] of OPTIONAL_SPELLINGS) forms = [...forms, ...forms.map((w) => w.replace(re, to))];
  const out = [...new Set(forms.map(normWord))].filter(Boolean);
  formsCache.set(word, out);
  return out;
}

/** Similarity (0–1) between an expected mushaf word and a heard word. */
export const similarity = (expected: string, heard: string) => {
  const y = normWord(heard);
  if (!y) return 0;
  let best = 0;
  for (const x of spokenForms(expected)) {
    if (x === y) return 1;
    best = Math.max(best, 1 - lev(x, y) / Math.max(x.length, y.length));
  }
  return best;
};

const CORRECT = 0.85;
// Above 0.5 so that الرحيم is never credited to الرحمن (exactly half their letters differ).
const CLOSE = 0.6;

// Names of the disconnected letters opening some surahs (الٓمٓ is recited "alif lam mim").
const LETTER_NAMES: Record<string, string> = {
  ا: "الف", ل: "لام", م: "ميم", ص: "صاد", ر: "را", ك: "كاف", ه: "ها", ي: "يا",
  ع: "عين", ط: "طا", س: "سين", ح: "حا", ق: "قاف", ن: "نون",
};
const OPENINGS = new Set(["الم", "المص", "الر", "المر", "كهيعص", "طه", "طسم", "طس", "يس", "ص", "حم", "عسق", "ق", "ن"]);
function spelledLetters(word: string): string | null {
  if (/\p{M}/u.test(word.replace(/\u0653/g, ""))) return null; // voweled: an ordinary word
  const letters = normalize(word).replace(/[^\u0621-\u064A]/g, "");
  return OPENINGS.has(letters) ? [...letters].map((c) => LETTER_NAMES[c] ?? c).join("") : null;
}

type Token = { text: string; /** Index of its last heard word. */ end: number };
/** Groups heard letter names ("الف لام ميم") back into the opening they spell. */
function groupLetters(expected: string[], heard: string[]): Token[] {
  let tokens: Token[] = heard.map((text, end) => ({ text, end }));
  for (const word of expected) {
    const spelled = spelledLetters(word);
    if (!spelled) continue;
    let best = { score: 0.75, at: -1, size: 0 };
    for (let at = 0; at < tokens.length; at++)
      for (let size = 1; size <= 5 && at + size <= tokens.length; size++) {
        const score = similarity(spelled, tokens.slice(at, at + size).map((x) => x.text).join(""));
        if (score > best.score) best = { score, at, size };
      }
    if (best.at < 0) continue;
    const end = tokens[best.at + best.size - 1]!.end;
    tokens = [...tokens.slice(0, best.at), { text: word, end }, ...tokens.slice(best.at + best.size)];
  }
  return tokens;
}

/**
 * Needleman–Wunsch style alignment of heard words onto expected words.
 * Words after the last aligned word stay "pending" unless `final` is true (then "missed").
 * The first `optional` words may be skipped without penalty.
 */
export function alignRecitation(expected: string[], heardText: string | string[], final = false, optional = 0): WordResult[] {
  const tokens = groupLetters(expected, typeof heardText === "string" ? mergeTranscripts([heardText]) : heardText);
  const heard = tokens.map((x) => x.text);
  const n = expected.length, m = heard.length;
  const GAP = -0.6;
  const sim = expected.map((e) => heard.map((h) => similarity(e, h)));
  const score = (i: number, j: number) => { const s = sim[i]![j]!; return s >= CLOSE ? s : s - 1; };
  const S = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = 1; i <= n; i++) S[i]![0] = Math.max(0, i - optional) * GAP;
  for (let j = 1; j <= m; j++) S[0]![j] = j * GAP;
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      S[i]![j] = Math.max(S[i - 1]![j - 1]! + score(i - 1, j - 1), S[i - 1]![j]! + GAP, S[i]![j - 1]! + GAP);
  // Free trailing gaps on expected side while reciting: pick best end row.
  let bi = n;
  if (!final && !m) bi = 0;
  else if (!final) { let best = -Infinity; for (let i = 0; i <= n; i++) if (S[i]![m]! >= best) { best = S[i]![m]!; bi = i; } }
  const out: WordResult[] = expected.map((word) => ({ word, status: "pending" as WordStatus }));
  if (final) for (const o of out) o.status = "missed";
  let i = bi, j = m;
  while (i > 0 && j > 0) {
    if (Math.abs(S[i]![j]! - (S[i - 1]![j - 1]! + score(i - 1, j - 1))) < 1e-9) {
      const s = sim[i - 1]![j - 1]!;
      out[i - 1] = { word: expected[i - 1]!, heard: heard[j - 1], at: tokens[j - 1]!.end, status: s >= CORRECT ? "correct" : s >= CLOSE ? "close" : "wrong" };
      i--; j--;
    } else if (Math.abs(S[i]![j]! - (S[i - 1]![j]! + GAP)) < 1e-9) { out[i - 1]!.status = "missed"; i--; }
    else j--;
  }
  while (i > 0) { out[i - 1]!.status = m > 0 && i <= optional ? "optional" : "missed"; i--; }
  return out;
}

export const accuracy = (r: WordResult[]) => {
  const done = r.filter((w) => w.status !== "pending" && w.status !== "optional");
  if (!r.length) return 0;
  const pts = r.reduce((a, w) => a + (w.status === "correct" ? 1 : w.status === "close" ? 0.5 : 0), 0);
  return Math.round((pts / Math.max(done.length, 1)) * 100);
};

const rawWords = (t: string) => t.split(/\s+/).filter((w) => normWord(w).length > 0);
const startsWith = (words: string[], prefix: string[]) =>
  prefix.length > 0 && prefix.length <= words.length && prefix.every((w, i) => normWord(w) === normWord(words[i]!));

/**
 * Joins recognizer results into one list of heard words. Android Chrome can emit cumulative
 * results ("بسم", "بسم الله", …): a result that extends the previous one replaces it.
 */
export function mergeTranscripts(parts: string[]): string[] {
  const kept: string[][] = [];
  for (const part of parts) {
    const words = rawWords(part);
    if (!words.length) continue;
    const last = kept[kept.length - 1];
    if (last && startsWith(words, last)) kept[kept.length - 1] = words;
    else kept.push(words);
  }
  // The vocative يا is attached to the next word in the mushaf (يَٰٓأَيُّهَا).
  const out: string[] = [];
  for (const w of kept.flat()) {
    if (out.length && normWord(out[out.length - 1]!) === "يا") out[out.length - 1] += w;
    else out.push(w);
  }
  return out;
}

/**
 * What the microphone heard since ayah `anchor`. One recognizer result often spans several
 * ayahs and gets revised as it grows, so ayahs are never cut out of the transcript: the whole
 * of it is aligned on ayahs anchor…focus instead.
 */
export type Track = {
  anchor: number;
  /** Words kept from previous recognizer sessions. */
  base: string[];
  /** Words of the running recognizer session. */
  live: string[];
  /** Leading live words to ignore (said before a manual jump). */
  skip: number;
};
export const startTrack = (anchor: number): Track => ({ anchor, base: [], live: [], skip: 0 });
export const hear = (t: Track, parts: string[]): Track => ({ ...t, live: mergeTranscripts(parts) });
export const jumpTrack = (t: Track, anchor: number): Track => ({ ...t, anchor, base: [], skip: t.live.length });

const heardWords = (t: Track) => [...t.base, ...t.live.slice(t.skip)];
const BASMALA = ["بسم", "الله", "الرحمن", "الرحيم"];
/** The text source prints the basmala inside ayah 1; except in Al-Fatiha it is not part of it. */
const basmalaLength = (ayah: string[]) =>
  ayah.length > BASMALA.length && BASMALA.every((w, i) => similarity(ayah[i]!, w) === 1) ? BASMALA.length : 0;

const alignTrack = (ayahs: string[][], t: Track, focus: number) =>
  alignRecitation(
    ayahs.slice(t.anchor - 1, focus).flat(), heardWords(t), false,
    t.anchor === 1 ? basmalaLength(ayahs[0] ?? []) : 0,
  );

/** An ayah is complete once every word is recognised (or may be skipped). */
export const isComplete = (r: WordResult[]) =>
  r.length > 0 && r.every((w) => w.status === "correct" || w.status === "close" || w.status === "optional");

/** Word results of ayah `focus` (1-based). */
export function alignFocus(ayahs: string[][], t: Track, focus: number): WordResult[] {
  const size = ayahs[focus - 1]?.length ?? 0;
  return size ? alignTrack(ayahs, t, focus).slice(-size) : [];
}

/** The recognizer stopped (silence) and restarts: keep only what belongs to ayah `focus`. */
export function restartTrack(ayahs: string[][], t: Track, focus: number): Track {
  const size = ayahs[focus - 1]?.length ?? 0;
  const before = alignTrack(ayahs, t, focus).slice(0, -size || undefined);
  const used = before.reduce((max, w) => Math.max(max, (w.at ?? -1) + 1), 0);
  return { anchor: focus, base: heardWords(t).slice(used), live: [], skip: 0 };
}
