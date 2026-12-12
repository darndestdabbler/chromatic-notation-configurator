/**
 * build-review-form-2.mjs — writes the operator's second review form for the
 * lines beyond the staff (session 93, after the third consult,
 * docs/planning/lines-beyond-the-staff-consult.md):
 * docs/planning/lines-beyond-the-staff-review-2.form.json, for Form App
 * (https://formapp.darndestdabbler.org/).
 *
 *   node docs/planning/lines-beyond-the-staff-mockups/screenshot.mjs
 *   node docs/planning/lines-beyond-the-staff-mockups/build-review-form-2.mjs
 *
 * It refuses to overwrite a form the operator has submitted.
 */
import { existsSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, "..", "lines-beyond-the-staff-review-2.form.json");
const FORM_WIDTH = 860;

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
const several = (fieldId, fieldLabel, options, helpText) => ({ fieldId, fieldLabel, fieldType: "checkbox-group",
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
        "<p>The second round of your review of the lines beyond the staff. Your first form, Sol and Argon's replies " +
        "and a synthesis are in <code>docs/planning/lines-beyond-the-staff-consult.md</code>.</p>" +
        "<p><strong>Already settled by your first form:</strong> one notehead for the notation (the average of its " +
        "twelve); the example strip in the editor; the export as proposed; key-signature marks keep their ledgers; " +
        "all four reference notations continue their line groups like the staff lines.</p>" +
        "<p><strong>Settings, not rules.</strong> As you asked, every reading choice below becomes a setting of the " +
        "notation. Your answers choose what a new notation starts with (the default) and what the four reference " +
        "notations use; another notation's designer can choose differently.</p>" +
        "<p><strong>What Sol and Argon said, in short:</strong></p><ul>" +
        "<li>Both: a gap guide the notehead touches should hold back the next line group, by default, on Oval-3-48 " +
        "and Oval-3-3579, and it should be a setting.</li>" +
        "<li>Both: your aim, telling notes apart, is the right one, and the tolerance question can go. Whether a " +
        "notehead touches a line is judged in whole semitones.</li>" +
        "<li>They differ on 4-369's C just below and just above the staff (0 and 24): Sol says it should take " +
        "nothing, like C in the staff's own middle gap; Argon says it should take the group, because below the " +
        "staff the gap is open on one side.</li>" +
        "<li>Both: <em>line group</em> and <em>gap guides</em> as words; the continued lines and the gap guides " +
        "set together, in one step; small pictures under the choices.</li></ul>" +
        "<p>Semitones count <strong>12 as the staff's middle</strong>. Save as you go, and press <strong>Mark " +
        "Feedback as Complete</strong> when done.</p>"),
    ],
  },
  {
    sectionId: "trigger", sectionTitle: "1. When the next line group comes in", sectionType: "standard",
    fields: [
      block("trigger-info", "The setting",
        "<p>A note just past the staff sits in a gap: between the staff's last line and the next line group. " +
        "<strong>Bring in the next line group when a note in the gap…</strong></p><ul>" +
        "<li><strong>(a) leaves the last line</strong>: its notehead no longer touches the staff's last line. Gap " +
        "guides do not count. (The first design.)</li>" +
        "<li><strong>(b) touches neither the last line nor a gap guide</strong>: as (a), but a gap guide the " +
        "notehead touches holds the note, as the guide does in the staff's own middle gap. (Sol and Argon, for " +
        "the ovals.)</li>" +
        "<li><strong>(c) reaches it</strong>: only once the notehead touches the next group's first line. A note " +
        "floating alone in the gap takes nothing, as C does at 12. (Sol, for 4-369.)</li></ul>" +
        "<p>Every choice also brings the group in once the notehead reaches it, and the setting works the same " +
        "way for <em>one line at a time</em>. In the four reference notations the choices differ only here:</p><ul>" +
        "<li><strong>Kite 4-369, Oval-4-369</strong> (no gap guides): (a) and (b) are the same. Under (c), C at 0 " +
        "and C at 24 take no lines.</li>" +
        "<li><strong>Oval-3-48</strong>: (b) and (c) are the same. Under them, B, C, C♯ and D (−1 to 2, and 23 to " +
        "26) take only their C guide; the next group comes in from A♯ at −2 and D♯ at 27.</li>" +
        "<li><strong>Oval-3-3579</strong>: (b) and (c) are the same. Under them, C and C♯ (0, 1, 24, 25) take only " +
        "their guides; the group comes in from B at −1 and D at 26.</li></ul>" +
        "<p>The first picture is Kite 4-369's own middle gap (9 to 15), where C at 12 touches no line. Then each " +
        "notation below and above its staff, under the choices that differ.</p>" +
        img("decision-trigger", "The three choices on Kite 4-369, Oval-3-48 and Oval-3-3579")),
      choice("trigger", "Which should a new notation start with, and the reference notations use?", [
        ["leaves", "(a) leaves the last line"],
        ["free", "(b) touches neither the last line nor a gap guide (4-369's C at 0 and 24 take the group)"],
        ["reaches", "(c) reaches it (4-369's C at 0 and 24 take nothing)"],
        ["per-notation", "Different for different reference notations (say which below)"],
        OTHER, UNSURE]),
      notes("trigger-notes", "Comments on when the next group comes in"),
    ],
  },
  {
    sectionId: "words", sectionTitle: "2. The words", sectionType: "standard",
    fields: [
      block("words-info", "What needs a name",
        "<p>Four things need names in the editor. Your proposals (Staff Core, Staff Periphery, Run or Staff Group) " +
        "are among the choices, with Sol's and Argon's. Both advised against <em>independent</em>/<em>dependent</em> " +
        "and <em>periphery</em> as words a beginner reads at first sight, and against <em>run</em> and " +
        "<em>sequence</em>, which read as melody; both kept your idea of a core as the way to explain it.</p>"),
      choice("words-core", "The lines that are always drawn", [
        ["core", "Core staff (yours and Argon's)"], ["fixed", "Fixed staff (Sol's; \"the fixed staff, or staff core\")"],
        ["staff", "Just \"Staff\", explained as the lines always drawn"], OTHER]),
      choice("words-beyond", "The staff's lines continued beyond it, drawn as notes need them", [
        ["extensions", "Staff extensions (Sol's)"], ["outer", "Outer line groups (Argon's)"],
        ["extended", "Extended staff lines (Argon's)"], ["periphery", "Staff periphery (yours)"], OTHER]),
      choice("words-group", "A set of evenly spaced lines (4-369 has two in its staff: 3 6 9 and 15 18 21)", [
        ["line-group", "Line group (Sol's and Argon's)"], ["staff-group", "Staff group (yours)"],
        ["run", "Run (yours)"], OTHER]),
      choice("words-guides", "The short lines a notation puts in its gaps (Oval-3-48's C)", [
        ["gap-guides", "Gap guides"], ["gap-ledgers", "Gap ledgers (Argon's alternative)"], OTHER]),
      notes("words-notes", "Comments on the words"),
    ],
  },
  {
    sectionId: "steps", sectionTitle: "3. Where the settings live", sectionType: "standard",
    fields: [
      block("steps-info", "The step, as Sol and Argon sketched it",
        "<p>Both suggested what you proposed: the core staff in one step, and everything beyond and between it " +
        "together, since the two interact. As drawn below: step 2 holds only the pattern of the core staff; step " +
        "4 holds the gap guides first (the next setting depends on them), then the lines beyond the core staff: " +
        "ordinary ledger lines or the continued line groups, when the next group comes in (question 1), a whole " +
        "group or one line at a time, and the line style. The words in the picture are placeholders for your " +
        "answers to question 2.</p>" +
        "<p>The first proposal had the lines beyond the staff in the Staff step and the gap guides in the Ledger " +
        "lines step.</p>" + img("decision-steps", "Step 4 holding the gap guides and the lines beyond the core staff")),
      choice("steps", "Where should these settings live?", [
        ["merged", "As drawn: the core staff in step 2; gap guides and the lines beyond it together in step 4"],
        ["first", "The first proposal: lines beyond the staff in the Staff step, gap guides in Ledger lines"],
        OTHER, UNSURE]),
      notes("steps-notes", "Comments on the steps"),
    ],
  },
  {
    sectionId: "pictures", sectionTitle: "4. Pictures for the settings", sectionType: "standard",
    fields: [
      block("pictures-info", "How a setting shows what it means",
        "<p>In the step above, the choices whose meaning words cannot carry are small pictures: each choice is a " +
        "card with a few notes drawn its way, the chosen one outlined (Argon's suggestion: always visible, so a " +
        "designer compares them at a glance). The other way is a button or link, <em>See the difference</em>, " +
        "that opens the pictures in a popup.</p>"),
      choice("pictures", "How should these settings show their pictures?", [
        ["inline", "As drawn: each choice a small picture, always shown"],
        ["popup", "Words for the choices, and a link or popup with the pictures"],
        OTHER, UNSURE]),
      notes("pictures-notes", "Comments on the pictures"),
    ],
  },
  {
    sectionId: "more", sectionTitle: "5. More settings", sectionType: "standard",
    fields: [
      block("more-info", "Decisions that could be settings too",
        "<p>You wrote that your defaults are rules of thumb and other notationists may think differently. These " +
        "were settled as rules in your first form; tick any that should be settings as well, with your answer as " +
        "the default. Already settings: ordinary ledgers or continued line groups; a whole group or one line at a " +
        "time; the line style (like the staff lines, like ledger lines, or custom: thickness, colour, length, and " +
        "whether neighbouring notes' lines join); and question 1.</p>"),
      several("more", "Which should also be settings?", [
        ["head", "Which notehead the touch test measures: one for the notation (the average), or each pitch's own"],
        ["keysig", "Key-signature marks beyond the staff: their ledgers, or the continued lines, as notes take"],
        ["guides-ledger-style", "Gap guides drawn as ledger lines, or in the continued lines' style"],
      ], "Leave all unticked to keep them as rules."),
      notes("more-notes", "Anything else that should be a setting"),
    ],
  },
  {
    sectionId: "overall", sectionTitle: "Anything else", sectionType: "standard",
    fields: [
      notes("overall-notes", "Anything else about the design, the consult or the pictures"),
    ],
  },
];

const form = {
  formTitle: "Lines beyond the staff: the second round",
  formDescription: "After Sol and Argon's third consult: when the next line group comes in, the words, where the settings " +
    "live, their pictures, and which decisions become settings. Save as you go; press Mark Feedback as Complete when " +
    "done, and save the completed copy over this file in the repository " +
    "(docs/planning/lines-beyond-the-staff-review-2.form.json).",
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
