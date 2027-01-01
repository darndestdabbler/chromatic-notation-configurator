/**
 * build-review-form.mjs — writes the operator's review form for the lines
 * beyond the staff (session 93), docs/planning/lines-beyond-the-staff-review.form.json,
 * for Form App (https://formapp.darndestdabbler.org/): one section for each
 * decision of the design's §10, its figure embedded (shots/decision-*.png,
 * from decisions.html through screenshot.mjs), the choice and a comment.
 *
 *   node docs/planning/lines-beyond-the-staff-mockups/screenshot.mjs
 *   node docs/planning/lines-beyond-the-staff-mockups/build-review-form.mjs
 *
 * The images are data URIs, so the form is one file; a wide one is drawn at
 * the form's width (width="100%"), the full size being in shots/.
 */
import { existsSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, "..", "lines-beyond-the-staff-review.form.json");
const FORM_WIDTH = 860;

// The operator submitted this form on 2026-12-12: it is their record now, not this script's output.
if (existsSync(OUT) && JSON.parse(readFileSync(OUT, "utf8")).status === "submitted") {
  console.error(`${path.relative(process.cwd(), OUT)} holds the operator's submitted answers: not overwritten.`);
  process.exit(1);
}

function img(name, alt) {
  const bytes = readFileSync(path.join(HERE, "shots", `${name}.png`));
  const width = bytes.readUInt32BE(16);
  const w = width > FORM_WIDTH ? "100%" : String(width);
  return `<p><img src="data:image/png;base64,${bytes.toString("base64")}" alt="${alt}" width="${w}"></p>` +
    `<p class="muted">Full size: <code>docs/planning/lines-beyond-the-staff-mockups/shots/${name}.png</code></p>`;
}

const block = (fieldId, fieldLabel, questionHtml) => ({ fieldId, fieldLabel, fieldType: "html-block", questionHtml });
const choice = (fieldId, fieldLabel, options, helpText) => ({ fieldId, fieldLabel, fieldType: "radio", required: true,
  ...(helpText ? { helpText } : {}), options: options.map(([value, label]) => ({ value, label })) });
const notes = (fieldId, fieldLabel, helpText) => ({ fieldId, fieldLabel, fieldType: "textarea", rows: 3,
  ...(helpText ? { helpText } : {}) });

const OTHER = ["other", "Something else (say what below)"];
const UNSURE = ["unsure", "Not sure: I need more (say what below)"];

const sections = [
  {
    sectionId: "start", sectionTitle: "Before you start", sectionType: "standard",
    fields: [
      block("about", "About this form",
        "<p>Session 93 designs the lines a note takes <strong>beyond the staff</strong> on a staff whose lines come in " +
        "octave groups (Kite 4-369, Oval-4-369, Oval-3-3579, Oval-3-48). The design is " +
        "<code>docs/planning/lines-beyond-the-staff-design.md</code>. Nothing is built yet: these decisions shape what " +
        "sessions 94 onward build.</p>" +
        "<p><strong>What is already decided</strong> (sessions 91 and 92):</p><ul>" +
        "<li>Beyond the staff a note takes the staff's own lines, continued in their groups, as if the staff went on.</li>" +
        "<li><strong>D, the whole group</strong> (the default): a note past the staff's last line brings in the whole next " +
        "group when its notehead <em>floats</em> clear of that line, or when it is at least as near the next line. " +
        "<strong>B, line by line</strong>, the other choice: the same test, one line at a time.</li>" +
        "<li>Three line styles: like the staff lines (thin, joined across neighbouring notes), like ledger lines, " +
        "or custom.</li></ul>" +
        "<p>Semitones count <strong>12 as the staff's middle</strong>: the staff spans 3 to 21 on the 4-369 notations and " +
        "4 to 20 on Oval-3-48. Each question below has a picture drawn with the Configurator's own code, the proposal " +
        "above the alternative so the notes line up. Choose an answer and add any comment; save as you go, and press " +
        "<strong>Mark Feedback as Complete</strong> when done.</p>"),
      block("overview", "The proposal at a glance",
        "<p>The Staff step as proposed, on Kite 4-369: the canvas's cards (C at 0 takes the group below, C at 24 the " +
        "group above) and the new <em>Beyond the staff</em> settings.</p>" + img("editor-staff-1440", "The Staff step with Beyond the staff")),
    ],
  },
  {
    sectionId: "guides", sectionTitle: "1. Gap guides and the reveal", sectionType: "standard",
    fields: [
      block("guides-info", "What is being decided",
        "<p>A <strong>gap guide</strong> is a ledger line the notation itself puts in a gap: Oval-3-48's C line (at 0 " +
        "and 24), Oval-3-3579's B and C♯ lines. Kite 4-369 and Oval-4-369 have none.</p>" +
        "<p><strong>Proposed:</strong> guides are independent of the continued lines. They do not count when deciding " +
        "whether the next group appears. So on Oval-3-48 the notes just past the staff (B, C, C♯ and D below it; B, C " +
        "and C♯ above it) take their C guide <em>and</em> the whole next group (−4 and −8 below, 28 and 32 above).</p>" +
        "<p><strong>Alternative:</strong> a guide in the gap <em>anchors</em> the note: it counts as the last line, so a " +
        "note that touches or sits on its guide brings in nothing more. Fewer lines near the staff, but B at −1 on " +
        "Oval-3-48 loses the −4 line that session 91 chose for it. On Oval-3-3579, C and C♯ (0, 1, 24, 25) take only " +
        "their guides.</p>" +
        "<p>In each pair below the top panel is the proposal and the bottom one the alternative.</p>" +
        img("decision-guides", "Gap guides: proposal and alternative on Oval-3-48 and Oval-3-3579")),
      choice("guides", "Should a gap guide count when deciding whether the next group appears?", [
        ["independent", "Proposed: no, guides are independent (more lines just past the staff)"],
        ["anchor", "Alternative: yes, a guide anchors the note (fewer lines; B at −1 on Oval-3-48 loses −4)"],
        OTHER, UNSURE]),
      notes("guides-notes", "Comments on the gap guides"),
    ],
  },
  {
    sectionId: "head", sectionTitle: "2. Which notehead the float test measures", sectionType: "standard",
    fields: [
      block("head-info", "What is being decided",
        "<p>The float test asks whether a notehead clears the last line. <strong>Proposed:</strong> it measures one " +
        "notehead for the whole notation, the average of its twelve crotchet noteheads, so which lines a pitch takes " +
        "is a property of the pitch and the notation. A note's duration, colour or a one-off size never moves where " +
        "a group appears. <strong>Alternative:</strong> each pitch's own notehead, so the test follows the ink exactly.</p>" +
        "<p><strong>None of the four reference notations is affected</strong>: their noteheads are all one size. It " +
        "matters only for a notation whose noteheads differ in size by pitch. The picture uses Oval-4-369 with its " +
        "sharps drawn smaller (2.5 semitones tall, the naturals 4), so the notation's average is 3.375 tall. The dashed " +
        "box is what the test measures. With the proposal, B at 23, whose own notehead touches the top line, takes the " +
        "group above, because the average notehead would clear it. With the alternative, B takes nothing and the group " +
        "starts at C.</p>" + img("decision-head", "One notehead extent or each note's own")),
      choice("head", "Which notehead should the float test measure?", [
        ["nominal", "Proposed: one notehead for the notation (the average)"],
        ["own", "Alternative: each pitch's own notehead"],
        OTHER, UNSURE]),
      notes("head-notes", "Comments on the notehead measured"),
    ],
  },
  {
    sectionId: "float", sectionTitle: "3. How clear of the line is floating", sectionType: "standard",
    fields: [
      block("float-info", "What is being decided",
        "<p>A notehead <em>floats</em> when white shows between it and the line. A staff line is 0.1 staff spaces " +
        "thick, so a notehead edge within 0.05 of the line's middle still touches the line's ink. " +
        "<strong>Proposed:</strong> floating means clear of the line's middle by <strong>more than 0.05 staff " +
        "spaces</strong>, so any visible white counts.</p>" +
        "<p>In the four reference notations a notehead clears a line by a whole semitone or more: ⅓ staff space on " +
        "the 4-369 notations, ½ on Oval-3-3579, ¼ on Oval-3-48. Any value below ¼ therefore gives the same lines in " +
        "all four. A larger value, \"a gap you can clearly see\" of more than ¼ staff space, changes one thing: " +
        "Oval-3-48's D at 2 (and the D an octave down, and so on) no longer brings in the group below.</p>" +
        img("decision-float", "How clear of the line a notehead must be")),
      choice("float", "How far clear of the line's middle must a notehead be to float?", [
        ["half-line", "Proposed: more than half a staff line (0.05 staff spaces), any visible white"],
        ["quarter", "More than a quarter staff space (Oval-3-48's D at 2 then takes no group)"],
        OTHER, UNSURE]),
      notes("float-notes", "Comments on floating"),
    ],
  },
  {
    sectionId: "words", sectionTitle: "4. The words, and which steps hold the settings", sectionType: "standard",
    fields: [
      block("words-info", "What is being decided",
        "<p><strong>Proposed:</strong> the lines beyond the staff are set in the <strong>Staff</strong> step (shown " +
        "above, under <em>The proposal at a glance</em>): <em>Outside the staff</em> (Ordinary ledger lines / Continue " +
        "the staff's line groups), <em>Show the next lines</em> (A whole group at a time / One line at a time) and " +
        "<em>Line style</em> (Like the staff lines / Like ledger lines / Custom…, which opens Thickness, Colour, " +
        "Length of a line on its own and Join neighbouring notes).</p>" +
        "<p>The <strong>Ledger lines</strong> step keeps the gap guides, renamed: <em>Gap guides</em> (None / Regular " +
        "spacing / Custom…) in place of today's Automatic / My own rules.</p>" +
        img("editor-ledgers-1440", "The Ledger lines step with Gap guides")),
      choice("words-place", "Where should the lines beyond the staff be set?", [
        ["staff", "Proposed: in the Staff step, with the gap guides in the Ledger lines step"],
        ["ledgers", "Both in the Ledger lines step"],
        OTHER, UNSURE]),
      choice("words", "Are the words right?", [
        ["yes", "Yes, as shown"],
        ["changes", "With changes (say which below)"],
        UNSURE]),
      notes("words-notes", "Words to change, and anything else about the steps"),
    ],
  },
  {
    sectionId: "strip", sectionTitle: "5. The strip in the Staff step", sectionType: "standard",
    fields: [
      block("strip-info", "What is being decided",
        "<p>The canvas's cards show one note each, so they can show which lines a note takes but never the joining " +
        "of lines across neighbouring notes. <strong>Proposed:</strong> the Staff step shows a small strip of a short " +
        "passage, above and below the staff, drawn in the chosen style. <strong>Alternative:</strong> a sentence " +
        "instead.</p>" + img("decision-strip", "The Staff step with the strip, and with words only")),
      choice("strip", "What should the Staff step show?", [
        ["strip", "Proposed: the strip of a short passage"],
        ["words", "Words only"],
        OTHER, UNSURE]),
      notes("strip-notes", "Comments on the strip"),
    ],
  },
  {
    sectionId: "export", sectionTitle: "6. The export and the engine", sectionType: "standard",
    fields: [
      block("export-info", "What is being decided",
        "<p>This is the engraving side, so you can approve it without the detail.</p><ul>" +
        "<li><strong>Like ledger lines</strong> needs no engine change: the export's existing table of each pitch's " +
        "ledgers, <code>cnb:ledgers-by-semitone</code>, holds the continued lines too, and engine 1.10.0 engraves it.</li>" +
        "<li><strong>Like the staff lines</strong> and <strong>Custom</strong> need an engine release, <strong>1.11.0</strong>. " +
        "The ledgers' table keeps only the gap guides, and a second table, <code>cnb:continued-lines-by-semitone</code>, " +
        "gives each pitch's continued lines, which the engine draws joined across neighbouring notes. Custom adds " +
        "<code>cnb:continued-line-thickness</code>, <code>-color</code>, <code>-length</code> and <code>-join</code>, " +
        "each written only when it differs from the staff line's.</li>" +
        "<li>The four reference notations would then export like the staff lines, so their exports need engine " +
        "1.11.0. Every other notation exports exactly as today.</li></ul>" +
        "<pre>#(set! cnb:continued-lines-by-semitone\n   '(… (0 . (-14 -12 -10)) (1 . ()) … (24 . (10 12 14)) …))   ; Kite 4-369</pre>"),
      choice("export", "The export's names and the engine release", [
        ["approve", "Approve as proposed"],
        ["changes", "With changes (say which below)"],
        UNSURE]),
      notes("export-notes", "Comments on the export"),
    ],
  },
  {
    sectionId: "keysig", sectionTitle: "7. Key-signature marks beyond the staff", sectionType: "standard",
    fields: [
      block("keysig-info", "What is being decided",
        "<p>A key signature's marks can sit beyond the staff: Oval-4-369's C major puts its upper tonic at 24, and " +
        "placed on every line set its lowest C is at 0. <strong>Proposed:</strong> the marks keep the lines the " +
        "canvas draws them today, as ledgers (none here), because a signature is a block of marks, not a run of " +
        "notes. <strong>Alternative:</strong> the marks take the continued lines, as notes do: C at 24 brings in the " +
        "group 27 30 33, and C at 0 the group −3 −6 −9.</p>" + img("decision-keysig", "Key-signature marks beyond the staff")),
      choice("keysig", "Which lines should a key signature's marks take beyond the staff?", [
        ["ledgers", "Proposed: their ledgers, as today"],
        ["continued", "The continued lines, as notes do"],
        OTHER, UNSURE]),
      notes("keysig-notes", "Comments on the key signature"),
    ],
  },
  {
    sectionId: "references", sectionTitle: "8. The four reference notations", sectionType: "standard",
    fields: [
      block("references-info", "What is being decided",
        "<p><strong>Proposed:</strong> all four reference notations continue their line groups with the defaults (D, " +
        "like the staff lines). Kite 4-369 and Oval-4-369 already continue their groups (session 90's interim rule). " +
        "Oval-3-3579 and Oval-3-48 today take LilyPond's ledger every staff space beyond the cards' pitches. The " +
        "picture shows the chromatic sweep below and above the staff on those two, today and continued (semitones " +
        "under the notes).</p>" + img("decision-references", "Oval-3-3579 and Oval-3-48 today and continued")),
      choice("references", "Which reference notations should continue their line groups?", [
        ["all", "Proposed: all four"],
        ["two", "Only Kite 4-369 and Oval-4-369; Oval-3-3579 and Oval-3-48 keep ordinary ledgers"],
        OTHER, UNSURE]),
      notes("references-notes", "Comments on the reference notations"),
    ],
  },
  {
    sectionId: "overall", sectionTitle: "Anything else", sectionType: "standard",
    fields: [
      notes("overall-notes", "Anything else about the design or the mock-ups",
        "The full mock-ups (the editor at 1440 and 1280 px, each notation's cards, the sweeps and two melodies in each " +
        "style) are in docs/planning/lines-beyond-the-staff-mockups/shots/."),
    ],
  },
];

const form = {
  formTitle: "Lines beyond the staff: the decisions",
  formDescription: "Session 93's design of the lines a note takes beyond the staff, on staves whose lines come in octave " +
    "groups. Eight decisions, each with a picture drawn by the Configurator's own code. Save as you go; press Mark " +
    "Feedback as Complete when done, and save the completed copy over this file in the repository " +
    "(docs/planning/lines-beyond-the-staff-review.form.json).",
  formVersion: "1.0",
  createdBy: "Claude (session 93)",
  createdDate: "2026-12-12T00:00:00Z",
  status: "blank",
  navigation: {
    navigationTitle: "Decisions",
    groups: sections.map(s => ({ groupId: s.sectionId, groupLabel: s.sectionTitle,
      target: { sectionId: s.sectionId, fieldId: (s.fields.find(f => f.fieldType !== "html-block") || s.fields[0]).fieldId } })),
  },
  sections,
};

writeFileSync(OUT, JSON.stringify(form, null, 2) + "\n");
console.log(`${path.relative(process.cwd(), OUT)}: ${(readFileSync(OUT).length / 1024 / 1024).toFixed(2)} MB`);
