import { act, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { MemorizeMushaf } from "@/components/MemorizeMushaf";
import { surahQuery } from "@/lib/quran";
import { getState, setState } from "@/lib/store";

const AYAHS = [
  "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
  "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ",
  "ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
  "مَٰلِكِ يَوْمِ ٱلدِّينِ",
];

class FakeRecognition {
  static last: FakeRecognition;
  onresult: ((e: unknown) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn();
  constructor() { FakeRecognition.last = this; }
  say(...parts: string[]) { act(() => this.onresult?.({ results: parts.map((transcript) => [{ transcript }]) })); }
  end() { act(() => this.onend?.()); }
}

beforeEach(() => {
  vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
  Element.prototype.scrollIntoView = vi.fn();
  setState(() => ({ memorizedAyahs: [], sessions: [] }));
  const { lang, reciter } = getState();
  const client = new QueryClient();
  client.setQueryData(surahQuery(1, lang, reciter).queryKey, AYAHS.map((ar, i) => ({ n: i + 1, global: i + 1, ar, audio: "" })));
  render(<QueryClientProvider client={client}><MemorizeMushaf /></QueryClientProvider>);
  fireEvent.click(screen.getAllByRole("button")[0]!);
});
afterEach(() => vi.unstubAllGlobals());

test("follows Al-Fatiha when the recognizer keeps one growing result", () => {
  const sr = FakeRecognition.last;
  sr.say("بسم الله الرحمن الرحيم");
  sr.say("بسم الله الرحمن الرحيم الحمد لله رب العالمين");
  sr.say("بسم الله الرحمن الرحيم الحمد لله رب العالمين الرحمن الرحيم");
  expect(getState().memorizedAyahs).toEqual(["1:1", "1:2", "1:3"]);
});

test("a silence in the middle of an ayah does not lose the words already said", () => {
  const sr = FakeRecognition.last;
  sr.say("بسم الله الرحمن الرحيم الحمد لله");
  sr.end();
  expect(sr.start).toHaveBeenCalledTimes(2);
  sr.say("رب العالمين", "الرحمن الرحيم");
  expect(getState().memorizedAyahs).toEqual(["1:1", "1:2", "1:3"]);
  sr.say("رب العالمين", "الرحمن الرحيم", "مالك يوم الدين");
  expect(getState().memorizedAyahs).toHaveLength(4);
  // Every word is counted once in the report.
  expect(getState().sessions.at(-1)).toMatchObject({ correct: 13, close: 0, wrong: 0, missed: 0 });
});
