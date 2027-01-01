/**
 * ai-assisted-workflow-tests.js — what an AI is given (session 119): the
 * guide (docs/playbook/ai-assisted-workflow.md), the examples' index
 * (cnb/assets/examples/README.md) and the site's llms.txt. Their addresses,
 * the guide's commands and its prompts are held to what is there.
 */
import { spawnSync } from "child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import { PARTS } from "../cli/config-file.mjs";
import { RETIRED_KEYS } from "../src/cnb-config-keys.js";
import { CNBConfigIO } from "../ui/config-io.js";
import { CNBSteps } from "../ui/steps.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const SITE = "https://configurator.darndestdabbler.org/";
const REPO = "https://github.com/darndestdabbler/chromatic-notation-configurator";
/** Where a companion's page may be. */
const COMPANIONS = ["https://notationtrainer.darndestdabbler.org/", "https://github.com/darndestdabbler/"];
const AI_EXAMPLES = "assets/examples/ai/";

const read = (file) => readFileSync(path.join(ROOT, file), "utf8").replaceAll("\r\n", "\n");
const guide = read("docs/playbook/ai-assisted-workflow.md");
const index = read("cnb/assets/examples/README.md");
const llms = read("cnb/site/llms.txt");

function assert(cond, msg) {
  if (!cond) throw new Error(msg || "Assertion failed");
}

function equal(got, want, msg) {
  assert(JSON.stringify(got) === JSON.stringify(want), `${msg}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`);
}

/** Every web address in a text. */
const addresses = (text) => [...new Set(text.match(/https?:\/\/[^\s)<>"'`|]+/g))].map(a => a.replace(/[.,;:]$/, ""));

/** A heading's anchor, as GitHub makes it. */
const anchor = (heading) => heading.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, "").replaceAll(" ", "-");
const anchors = (markdown) => [...markdown.replace(/^```[^]*?^```/gm, "").matchAll(/^#+ (.*)$/gm)].map(m => anchor(m[1]));

/** The text under a heading, to the next one of its level or above. */
function section(markdown, heading) {
  const level = heading.match(/^#+/)[0].length;
  const start = markdown.indexOf(`\n${heading}\n`);
  assert(start >= 0, `no heading "${heading}"`);
  const body = markdown.slice(start + heading.length + 2);
  const end = body.search(new RegExp(`^#{1,${level}} `, "m"));
  return end < 0 ? body : body.slice(0, end);
}

const fences = (markdown, language) =>
  [...markdown.matchAll(new RegExp(`^ *\`\`\`${language}\\n([^]*?)^ *\`\`\`$`, "gm"))].map(m => m[1]);

/** The guide's parts, in its order: { heading, body, part }. */
function guideParts() {
  const all = section(guide, "## A prompt for each part");
  return [...all.matchAll(/^### (.*)$/gm)].map(([, heading]) => {
    const body = section(guide, `### ${heading}`);
    return { heading, body, part: body.match(/--part ([\w-]+)/)?.[1] };
  });
}

/** Run a command of the guide's from the repository's root. */
const run = (args) => spawnSync(process.execPath, args, { cwd: ROOT, encoding: "utf8", timeout: 60000 });

export const tests = [
  { name: "the guide, the index and llms.txt: every address is a file the assembled site holds, this repository's page or a companion's", fn: () => {
    const site = mkdtempSync(path.join(os.tmpdir(), "cnb-ai-site-"));
    try {
      const made = run(["cnb/site/assemble-site.mjs", site]);
      assert(made.status === 0, made.stderr);
      for (const [name, text] of Object.entries({ guide, index, "llms.txt": llms })) {
        const found = addresses(text);
        assert(found.length > 3, `${name}: its addresses`);
        for (const address of found) {
          const [page, hash] = address.replace(/\.git$/, "").split("#");
          if (page.startsWith(SITE)) {
            const file = path.join(site, page.slice(SITE.length));
            assert(existsSync(page.endsWith("/") ? path.join(file, "index.html") : file), `${name}: ${address} is not on the site`);
          } else if (page === REPO) {
            assert(!hash || anchors(read("README.md")).includes(hash), `${name}: the README has no "${hash}"`);
          } else {
            assert(COMPANIONS.some(c => page.startsWith(c) && page.length > c.length), `${name}: ${address} is no companion's page`);
          }
        }
        // A relative link would break in one of the two places it is read.
        for (const [, to] of text.matchAll(/\]\(([^)]*)\)/g)) {
          assert(to.startsWith("https://") || (to.startsWith("#") && anchors(text).includes(to.slice(1))), `${name}: the link ${to}`);
        }
      }
      for (const [file, text] of [["llms.txt", llms], ["guide/ai-assisted-workflow.md", guide], ["assets/examples/README.md", index]]) {
        assert(readFileSync(path.join(site, file), "utf8").replaceAll("\r\n", "\n") === text, `the site's ${file}`);
      }
      // The index lists every example the site holds, and the tutorial's.
      const listed = addresses(index).filter(a => a.endsWith(".json"));
      const held = ["gallery", "reference-notations", "ai"].flatMap(folder =>
        readdirSync(path.join(site, "assets/examples", folder)).filter(f => f.endsWith(".json"))
          .map(f => `${SITE}assets/examples/${folder}/${f}`));
      assert(held.length > 30, `${held.length} examples`);
      equal(listed.toSorted(), [...held, `${SITE}tutorial/downloads/tutorial.json`].toSorted(), "the index's examples");
    } finally {
      rmSync(site, { recursive: true, force: true });
    }
  }},

  { name: "the guide's commands: every one runs but the three that clone and install, which are as they should be", fn: () => {
    const lines = fences(guide, "bash").flatMap(b => b.trim().split("\n").map(l => l.trim()));
    const [clone, cd, install, ...commands] = lines;
    equal([clone, cd, install], [`git clone ${REPO}.git`, "cd chromatic-notation-configurator", "npm install"], "the setup");
    equal([...new Set(commands.map(c => c.split(" ")[2]))], ["validate", "render", "export"], "the loop's verbs");
    const out = mkdtempSync(path.join(os.tmpdir(), "cnb-ai-guide-"));
    try {
      for (const command of commands) {
        const [node, script, verb, config, file, ...rest] = command.split(" ");
        assert(node === "node" && script === "cnb/cli/cnb.mjs", command);
        // A file it writes goes to the temporary folder.
        const writes = verb !== "validate";
        const target = writes ? path.join(out, file) : file;
        const r = run([script, verb, config, target, ...rest].filter(Boolean));
        if (rest.includes("--png") && r.status === 2 && r.stderr.includes("playwright-core install chromium")) {
          // The browser UAT, which needs a Chromium, always runs it (uat-site.mjs).
          console.log("  (the guide's --png command not run here: no Chromium)");
          continue;
        }
        assert(r.status === 0, `${command}: ${r.stderr}`);
        assert(!writes || existsSync(target), `${command} wrote no file`);
      }
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  }},

  { name: "the guide's prompts: one for each part, in the steps' order and under their titles, and one for a whole notation; each names its schema, and its kept answer passes the command", fn: () => {
    const ordered = [...new Set(CNBSteps.map(s => s.component).filter(c => PARTS.includes(c)))];
    // By the step the registry of parts sends each part's file to, as the guide says: the noteheads are
    // step 5's, and only their height is set at step 1.
    ordered.sort((a, b) => CNBSteps.findIndex(s => s.id === CNBConfigIO.PARTS[a].step) - CNBSteps.findIndex(s => s.id === CNBConfigIO.PARTS[b].step));
    const parts = guideParts();
    equal(parts.map(p => p.part), [...ordered, ...PARTS.filter(p => !ordered.includes(p))], "the parts");

    const answered = [...parts, { heading: "a whole notation", body: section(guide, "## A prompt for a whole notation"), part: null }];
    for (const { heading, body, part } of answered) {
      const words = body.replace(/\s+/g, " ");
      for (const step of CNBSteps.filter(s => part && s.component === part)) {
        assert(words.includes(`*${step.title}*`), `${heading}: step ${step.number}, ${step.title}`);
      }
      const prompts = fences(body, "text");
      assert(prompts.length === 1, `${heading}: one prompt`);
      const schema = `${SITE}schemas/1.0/${part ?? "config"}.schema.json`;
      assert(prompts[0].includes(schema), `${heading}: its schema's address`);
      const [answer, ...others] = addresses(body).filter(a => a.startsWith(SITE + AI_EXAMPLES));
      assert(answer && others.length === 0, `${heading}: its answer's address`);
      const file = path.join("cnb", answer.slice(SITE.length));
      const config = JSON.parse(read(file));
      equal(config.$schema, schema, `${file}: $schema`);
      equal(CNBConfigIO.partAlone(config), part, `${file}: the part it holds`);
      const r = run(["cnb/cli/cnb.mjs", "validate", file, ...(part ? ["--part", part] : [])]);
      assert(r.status === 0, `${file}: ${r.stdout}${r.stderr}`);
    }
    equal(readdirSync(path.join(ROOT, "cnb", AI_EXAMPLES)).toSorted(), [...PARTS, "whole-notation"].map(p => `${p}.json`).toSorted(), "the kept answers");
  }},

  { name: "the guide, the index and llms.txt name nothing that was removed, but where the guide says what not to invent", fn: () => {
    const removed = [...new Set(RETIRED_KEYS.flatMap(([, keys]) => keys)),
      "palette", "palettes", "cbSafeColors", "useCBSafe", "schemeSymbols", "notehead-chords", "octave-groups",
      "cnb:use-accessible-colors", "cnb:multinote-padding", "cnb:stems-behind-heads"];
    const invent = section(guide, "## What not to invent");
    assert(/palette/i.test(invent), "the guide says there is no palette");
    for (const [name, text] of Object.entries({ guide: guide.replace(invent, ""), index, "llms.txt": llms })) {
      for (const word of removed) {
        assert(!new RegExp(`(?<![\\w-])${word}(?![\\w-])`, "i").test(text), `${name} names ${word}, which was removed`);
      }
    }
  }},
];
