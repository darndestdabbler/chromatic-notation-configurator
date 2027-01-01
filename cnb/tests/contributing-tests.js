/**
 * contributing-tests.js — what a contributor is given (session 121): the
 * tests workflow and CONTRIBUTING.md's table of suites are held to
 * dabbler.yaml, every test file is in the runner's list, and every link in
 * the README and the contributor's pages leads somewhere.
 */
import { existsSync, readFileSync, readdirSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const REPO = "https://github.com/darndestdabbler/chromatic-notation-configurator";
/** The repository's pages on GitHub that are no file of it. */
const GITHUB_PAGES = ["/discussions", "/issues/new/choose", "/security/advisories/new", "/security/policy"];
const PAGES = ["README.md", "CONTRIBUTING.md", "CODE_OF_CONDUCT.md", "SECURITY.md", "AGENTS.md",
  "docs/maintaining.md", ".github/pull_request_template.md", ".github/ISSUE_TEMPLATE/config.yml"];

const read = (file) => readFileSync(path.join(ROOT, file), "utf8").replaceAll("\r\n", "\n");

function assert(cond, msg) {
  if (!cond) throw new Error(msg || "Assertion failed");
}

function equal(got, want, msg) {
  assert(JSON.stringify(got) === JSON.stringify(want), `${msg}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`);
}

/** Each suite of dabbler.yaml, [name, command], read as text. */
const suites = () => [...read("dabbler.yaml").matchAll(/^ +- name: (\S+)\n +command: (.+)$/gm)].map(m => [m[1], m[2]]);

/** A page's headings as GitHub's anchors, its code blocks left out. */
const anchors = (markdown) => [...markdown.replace(/^```[^]*?^```/gm, "").matchAll(/^#+ (.*)$/gm)]
  .map(m => m[1].toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, "").replaceAll(" ", "-"));

/** Where a page's links lead: inline links, reference definitions, <…> and a form's url. */
const links = (text) => [/\]\(([^)\s]+)\)/g, /^\[[^\]]+\]: (\S+)$/gm, /<(https?:[^>\s]+)>/g, /^ +url: (\S+)$/gm]
  .flatMap(pattern => [...text.matchAll(pattern)].map(m => m[1]));

/** What is wrong with a link of a page, or null. Another site's address is not opened. */
function broken(page, link) {
  let target = link, from = path.dirname(page);
  if (link === REPO || link.startsWith(REPO + "/")) {
    const rest = link.slice(REPO.length);
    if (rest === "" || GITHUB_PAGES.includes(rest)) return null;
    if (!rest.startsWith("/blob/main/")) return "no page of the repository's";
    target = rest.slice("/blob/main/".length);
    from = ".";
  } else if (/^https?:/.test(link)) {
    return null;
  }
  const [file, hash] = target.split("#");
  const found = file ? path.join(from, file) : page;
  if (!existsSync(path.join(ROOT, found))) return "no such file";
  return !hash || anchors(read(found)).includes(hash) ? null : "no such heading";
}

export const tests = [
  { name: "the tests workflow runs cnb-unit's own command, after npm ci, on every pull request and every push to main", fn: () => {
    const workflow = read(".github/workflows/tests.yml");
    const unit = suites().find(([name]) => name === "cnb-unit");
    equal([...workflow.matchAll(/^ +- run: (.+)$/gm)].map(m => m[1]), ["npm ci", unit[1]], "its commands");
    assert(/^on:\n  pull_request:\n  push:\n    branches: \[main\]$/m.test(workflow), "when it runs");
  }},

  { name: "CONTRIBUTING.md's table is dabbler.yaml's suites, each with its command", fn: () => {
    const rows = [...read("CONTRIBUTING.md").matchAll(/^\| `(cnb-[\w-]+)` \|.*\| `([^`]+)` \|$/gm)].map(m => [m[1], m[2]]);
    assert(rows.length > 1, "the table's rows");
    equal(rows, suites(), "the suites");
  }},

  { name: "every *-tests.js file is in run-tests.js's list, so the suite runs it", fn: () => {
    const runner = read("cnb/tests/run-tests.js");
    const files = readdirSync(path.join(ROOT, "cnb/tests")).filter(f => f.endsWith("-tests.js") && f !== "run-tests.js");
    assert(files.length > 40, `${files.length} test files`);
    equal(files.filter(f => !runner.includes(`\n  "./${f}",\n`)), [], "not in the list");
  }},

  { name: "every link in the README, the contributor's pages and docs/maintaining.md leads to a file and a heading that are there", fn: () => {
    const bad = [];
    for (const page of PAGES) {
      const found = links(read(page));
      assert(found.length > 0, `${page}: its links`);
      for (const link of found) {
        const why = broken(page, link);
        if (why) bad.push(`${page}: ${link}, ${why}`);
      }
    }
    assert(bad.length === 0, bad.join("; "));
  }},

  { name: "the link check finds a file, a heading and a page that are not there", fn: () => {
    for (const link of ["no-such-file.md", "#no-such-heading", "CONTRIBUTING.md#no-such-heading", `${REPO}/blob/main/no-such-file.md`, `${REPO}/no-such-page`]) {
      assert(broken("README.md", link), `${link} passes`);
    }
  }},
];
