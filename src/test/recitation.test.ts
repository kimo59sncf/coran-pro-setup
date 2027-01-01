import { test, expect } from "vitest";
import {
  alignFocus, alignRecitation, hear, jumpTrack, mergeTranscripts, restartTrack, splitWords, startTrack,
} from "@/lib/recitation";
const v = splitWords("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ");
test("align", () => {
  expect(alignRecitation(v, "بسم الله الرحمن الرحيم", true).map(r=>r.status)).toEqual(["correct","correct","correct","correct"]);
  expect(alignRecitation(v, "بسم الله", false).map(r=>r.status)).toEqual(["correct","correct","pending","pending"]);
  expect(alignRecitation(v, "بسم الله الرحيم", true).map(r=>r.status)).toEqual(["correct","correct","missed","correct"]);
});

const fatiha = [
  "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
  "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ",
  "ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
  "مَٰلِكِ يَوْمِ ٱلدِّينِ",
].map(splitWords);
const statuses = (r: { status: string }[]) => r.map((w) => w.status);

test("Uthmani spelling matches standard spelling", () => {
  const all = (uthmani: string, heard: string) =>
    expect(new Set(statuses(alignRecitation(splitWords(uthmani), heard, true)))).toEqual(new Set(["correct"]));
  all("ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ", "الحمد لله رب العالمين");
  all("مَٰلِكِ يَوْمِ ٱلدِّينِ", "مالك يوم الدين");
  all("ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ", "اهدنا الصراط المستقيم");
  all("ٱلسَّمَٰوَٰتِ ٱلصَّلَوٰةَ ءَامَنُوا۟ ٱلَّيْلِ", "السماوات الصلاة آمنوا الليل");
  all("يَٰٓأَيُّهَا ٱلَّذِينَ", "يا أيها الذين");
});

test("الرحيم alone is never credited to الرحمن", () => {
  expect(statuses(alignRecitation(fatiha[2]!, "الرحيم"))).toEqual(["missed", "correct"]);
});

/** Replays recognizer snapshots the way MemorizeMushaf does, auto-advancing on completion. */
function replay(snapshots: string[][]) {
  let track = startTrack(1), focus = 1;
  for (const snap of snapshots) {
    track = hear(track, snap);
    while (focus < fatiha.length) {
      const r = alignFocus(fatiha, track, focus);
      if (!r.every((w) => w.status === "correct" || w.status === "close")) break;
      focus++;
    }
  }
  return { focus, track };
}

test("ayahs recited in one breath are followed inside a single growing result", () => {
  const { focus, track } = replay([
    ["بسم الله الرحمن الرحيم"],
    ["بسم الله الرحمن الرحيم الحمد لله"],
    ["بسم الله الرحمن الرحيم الحمد لله رب العالمين الرحمن"],
    ["بسم الله الرحمن الرحيم الحمد لله رب العالمين الرحمن الرحيم"],
  ]);
  expect(focus).toBe(4);
  expect(statuses(alignFocus(fatiha, track, 4))).toEqual(["pending", "pending", "pending"]);
});

test("separate results are not glued together and Android cumulative results are not duplicated", () => {
  expect(mergeTranscripts(["بسم الله", "الرحمن الرحيم"])).toEqual(["بسم", "الله", "الرحمن", "الرحيم"]);
  expect(mergeTranscripts(["بسم", "بسم الله", "بسم الله الرحمن"])).toEqual(["بسم", "الله", "الرحمن"]);
  // Ayah 3 repeats the end of ayah 1: must be kept.
  expect(mergeTranscripts(["بسم الله الرحمن الرحيم", "الرحمن الرحيم"])).toHaveLength(6);
});

test("a recognizer restart keeps the words already recited in the current ayah", () => {
  let track = hear(startTrack(1), ["بسم الله الرحمن الرحيم الحمد لله"]);
  track = restartTrack(fatiha, track, 2);
  expect(track.anchor).toBe(2);
  track = hear(track, ["رب العالمين"]);
  expect(statuses(alignFocus(fatiha, track, 2))).toEqual(["correct", "correct", "correct", "correct"]);
});

test("a manual jump drops what was said before, not what follows in the same result", () => {
  let track = hear(startTrack(1), ["بسم الله"]);
  track = jumpTrack(track, 3);
  expect(statuses(alignFocus(fatiha, track, 3))).toEqual(["pending", "pending"]);
  track = hear(track, ["بسم الله الرحمن الرحيم"]);
  expect(statuses(alignFocus(fatiha, track, 3))).toEqual(["correct", "correct"]);
});

const follow = (ayah: string, heard: string) => statuses(alignFocus([splitWords(ayah)], hear(startTrack(1), [heard]), 1));
const ikhlas = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ قُلْ هُوَ ٱللَّهُ أَحَدٌ";

test("the basmala printed before ayah 1 may be recited or not", () => {
  const four = (s: string) => Array<string>(4).fill(s);
  expect(follow(ikhlas, "")).toEqual([...four("pending"), ...four("pending")]);
  expect(follow(ikhlas, "قل هو الله أحد")).toEqual([...four("optional"), ...four("correct")]);
  expect(follow(ikhlas, "بسم الله الرحمن الرحيم قل هو الله أحد")).toEqual([...four("correct"), ...four("correct")]);
  // In Al-Fatiha the basmala is the ayah itself.
  expect(follow("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", "الرحمن الرحيم")).toEqual(["missed", "missed", "correct", "correct"]);
});

test("disconnected letters are recognised when spelled out", () => {
  expect(follow("الٓمٓ", "الف لام ميم")).toEqual(["correct"]);
  expect(follow("الٓمٓ", "ألم")).toEqual(["correct"]);
  expect(follow("كٓهيعٓصٓ", "كاف ها يا عين صاد")).toEqual(["correct"]);
  expect(follow("يسٓ", "ياسين")).toEqual(["correct"]);
  expect(follow("طه", "طاها")).toEqual(["correct"]);
  expect(follow("قٓ ۚ وَٱلْقُرْءَانِ ٱلْمَجِيدِ", "قاف والقرآن المجيد")).toEqual(["correct", "correct", "correct"]);
  expect(follow("الٓمٓ", "قل هو الله")).not.toContain("correct");
});

test("words after spelled-out letters stay in place across ayahs", () => {
  const ayahs = ["الٓمٓ", "ذَٰلِكَ ٱلْكِتَٰبُ لَا رَيْبَ"].map(splitWords);
  const track = hear(startTrack(1), ["الف لام ميم ذلك الكتاب"]);
  const expected = ["correct", "correct", "pending", "pending"];
  expect(statuses(alignFocus(ayahs, track, 2))).toEqual(expected);
  expect(statuses(alignFocus(ayahs, restartTrack(ayahs, track, 2), 2))).toEqual(expected);
});
