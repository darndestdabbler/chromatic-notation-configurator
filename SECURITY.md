# Security

## What the Configurator touches

**The page** is static files that run in your browser. It:

- **sends nothing anywhere**: there is no account, no server behind it and no
  analytics, and once it has loaded it makes no request to another site;
- **reads the files you give it**: a notation's JSON, or an SVG you import;
- **writes the files you save**: the notation's JSON and its LilyPond export,
  in the folder you choose, or your downloads folder where the browser has no
  save dialog;
- **keeps the notation in progress in this browser**, with its step and the
  canvas's size, so that a reload brings it back. Other sites cannot read
  it, and clearing the site's data removes it.

The site is served by GitHub Pages, which sees what any web host sees of a
visit.

**The command**, `cnb/cli/cnb.mjs`, reads the config it is given and writes
the file it is told to. It starts another program only when asked: Chromium
for `render --png`, and the engine's Python tool and LilyPond for
`render --engrave`. It makes no network connection of its own.

**An export is a program.** LilyPond runs the `.ly` file it is given. Every
value a config holds is written into the export as inert text or refused, so
a config from someone you do not trust should not be able to run anything.
One that can is a security fault, and so is a config or an SVG that runs a
script in the page.

## Supported versions

Only the latest release is fixed, which is the one the
[site](https://configurator.darndestdabbler.org/) runs. A fix ships as a new
release.

## Reporting a fault privately

Please do not open a public issue for a security fault. Instead, either:

- use GitHub's private report: on the repository's **Security** tab,
  choose **Report a vulnerability**
  ([direct link](https://github.com/darndestdabbler/chromatic-notation-configurator/security/advisories/new)); or
- write to **darndestdabbler@gmail.com**.

Say what the fault is, where it happens (the site, a clone, or the command),
and how to reproduce it: a config or an SVG that shows it, or the steps. You
will have an answer as soon as the maintainer can give one, and the fault is
fixed, and credited if you wish, in the release that closes it.
