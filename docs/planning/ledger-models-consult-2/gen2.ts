// Data for the ledger mock-up: per notation, the chromatic sweep's heads and
// two melodies engraved by the trainer's own phraseScene/phraseSceneToSvg,
// once with no ledgers (the page adds its own) and once as the pack draws them.
import { readFileSync, writeFileSync } from "node:fs";
import {
  loadNotation, midiNumber, parsePhrase, phraseScene, phraseSceneToSvg, quarterNoteScene,
} from "D:/Projects/chromatic-notation-trainer/packages/core/src/index.ts";

const base = "D:/Projects/chromatic-notation-trainer/packages/core/fixtures/packs/";
const out = "C:/Users/denmi/AppData/Local/Temp/claude/s/106173149902/scratchpad/data2.json";
const ids = [["kite-4-369", "Kite 4-369"], ["oval-4-369", "Oval-4-369"], ["oval-3-3579", "Oval-3-3579"], ["oval-3-48", "Oval-3-48"]];
const PASSAGES = [
  { id: "above", name: "Melody above the staff",
    text: "\\time 4/4 \\key c \\major a''8 b''8 c'''8 d'''8 e'''8 f'''8 g'''8 a'''8 | b'''4 r8 c''''8 a'''4 f'''4 | d'''2 r4 c'''4 | bes''16 c'''16 d'''16 e'''16 f'''16 g'''16 a'''16 b'''16 c''''4 g'''4 | c''''1" },
  { id: "below", name: "Melody below the staff",
    text: "\\time 4/4 \\key c \\major d'8 c'8 b8 a8 g8 f8 e8 d8 | c4 r8 e8 g4 b4 | d'2 r4 a4 | f16 e16 d16 c16 d16 e16 f16 g16 a4 c'4 | c1" },
];

const data = ids.map(([id, name]) => {
  const config = JSON.parse(readFileSync(`${base}${id}/${id}-config.json`, "utf8"));
  const n = loadNotation(config);
  const bare = loadNotation(config);
  bare.ledgers.templates = [];
  const lines = quarterNoteScene(n, 72).staffLines;
  const shapes: Record<string, any> = {};
  const shapeOf = (s: string) => {
    const sh = n.shapes[s];
    shapes[s] ??= { d: sh.svgPath, h: sh.svgHollowPath ?? null, k: sh.semitoneHeight / sh.naturalHeight,
      w: sh.naturalWidth * sh.semitoneHeight / sh.naturalHeight, ht: sh.semitoneHeight };
    return s;
  };
  const heads: any[] = [];
  for (let m = 48; m <= 96; m++) {
    const s = quarterNoteScene(n, m);
    const sh = n.shapes[s.head.shape];
    heads.push({ m, p: m - 72, y: +s.head.y.toFixed(3), s: shapeOf(s.head.shape), c: s.head.color, o: s.head.hollow && !!sh.svgHollowPath, l: s.ledgers });
  }
  const passages = PASSAGES.map((P) => {
    const phrase = parsePhrase(P.text);
    const plain = phraseScene(bare, phrase, Infinity);
    const today = phraseScene(n, phrase, Infinity);
    const [line] = plain.lines;
    const events: any[] = [];
    const byNote = new Map<string, any>();
    for (const h of line.heads) {
      const key = `${h.bar}:${h.note}`;
      let e = byNote.get(key);
      if (!e) {
        const pitch = phrase.bars[h.bar][h.note].pitch!;
        e = { kind: "note", p: midiNumber(pitch) - 72, y: +h.y.toFixed(3), s: shapeOf(h.shape), xs: [] as number[] };
        byNote.set(key, e);
        events.push(e);
      }
      e.xs.push(+h.x.toFixed(3));
    }
    for (const r of line.rests) events.push({ kind: "rest", x: +r.x.toFixed(3) });
    events.sort((a, b) => (a.kind === "rest" ? a.x : Math.min(...a.xs)) - (b.kind === "rest" ? b.x : Math.min(...b.xs)));
    return { id: P.id, name: P.name, plain: phraseSceneToSvg(plain, bare), today: phraseSceneToSvg(today, n), events };
  });
  return { id, name, space: n.staff.semitonesPerStaffSpace, lines, shapes, heads, passages };
});
writeFileSync(out, JSON.stringify(data));
for (const d of data) console.log(d.id, d.passages.map((p) => `${p.id}: ${p.events.length} events, ${p.plain.length}+${p.today.length} chars, ${p.plain.slice(0, 90)}`).join("\n  "));
