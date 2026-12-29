# Religion Atlas

An interactive atlas of the history of religions. It shows how they started, what they share, and where they differ.

- Specification: `SPEC.md`
- Decision log: [DECISIONS.md](DECISIONS.md)

## Start the atlas

A browser cannot read the data files if you open `index.html` directly. Use a local web server.

1. Open a terminal in this folder.
2. Run `python -m http.server 8765 --bind 127.0.0.1`.
3. Open `http://127.0.0.1:8765/` in a browser.

There is no build step, and there is nothing to install.

## Files

| Path | Content |
|---|---|
| `index.html`, `css/`, `js/` | The application |
| `js/river.js` | The timeline drawing |
| `js/theme.js` | Light and dark mode. The colors of both modes are variables at the start of `css/atlas.css`. |
| `js/pages/` | One file for each type of page |
| `data/index.json` | Traditions, families, dates, and short entries |
| `data/links.json` | Connections, with cause, confidence, and sources |
| `data/themes/` | The first seven themes, in the long format |
| `data/theme-sets/` | The other 89 themes, in the short format. Each file has several themes and their links. |
| `data/additions.json`, `additions-2.json` | More versions and notes for the themes, in the order of the traditions. The second file is for the 22 themes of the twelfth request. `js/additions.js` joins them with the themes. |
| `data/learn/` | The section "Learn": claims, words, figures, teachers, feasts, and theories |
| `data/daily.json` | Nine questions about daily life, with an answer for each full tradition |
| `data/pairs.json` | Written comparisons of two religions |
| `data/bible.json` | Bible passages in the order of the books, with their themes |
| `data/source-sets.json`, `source-sets-2.json`, `source-sets-3.json` | Short lists of sources. Put new sources in the third file. `js/sources.js` makes the full records. |
| `js/expand.js` | Changes the short format into the long format when the site loads |
| `data/traditions/` | The 17 full traditions. The optional field `figures` lists the gods and main figures. |
| `data/questions.json`, `beliefs.json`, `paths.json` | Large questions, belief map, and guided paths |
| `data/threads.json` | The broad beliefs on the page "Common threads". `except` lists each tradition that does not have the belief. The page counts the other threads from the themes. |
| `data/sources.json` | All sources |
| `images/`, `vendor/` | Images, D3, and fonts, with licenses |
| `tools/` | Checks and research tools. The site does not use them. |
| `research/` | Downloaded source texts, for the checks only |

## Check the data

Run these commands after each change to the data:

- `node tools/validate.mjs` finds missing sources, incorrect references, and incomplete entries.
- `node tools/check-quotes.mjs` compares each quotation with the downloaded source text.
- `node tools/check-facts.mjs <file>` compares names, numbers, and events with the sources. Each line of the file is `entry | source | fact ; fact`.
- `node tools/search-gaps.mjs [tradition]` searches the sources of a tradition for each theme with the state "not researched".

If `research/cache` is empty, run `node tools/fetch-sources.mjs` first.

These checks cannot confirm that a claim is true.

## The short format

- `elements` of a theme is a list of names. Each version has one text for each name, in the same order.
- The first character of the text is the state: `+` present, `~` partial, `-` absent, `?` uncertain.
- `date` is `[earliest, latest, "label"]`. A year before 1 CE is negative.
- `passages` contains `["quotation", "place in the text", "source id"]`.
- A version or a link has the status of its theme, if it has no `status` of its own.
- `checkedDates` lists the versions with a date that a source confirms. The others show "Date not checked".

## The additions files

Each additions file has one record for each tradition, with these optional parts:

- `versions` is a list of versions in the short format. The field `theme` names the theme.
- `notes` contains `"theme": ["state", "note", ["source id"]]`.
- `searched` lists the themes that a search of the sources did not find. The site shows "Not found" and a standard note.

## Add a theme

1. Add the theme to a file in `data/theme-sets/`.
2. Add its `id` to one group in `themeGroups` in `data/index.json`.
3. If a Bible passage belongs to the theme, add the passage to `data/bible.json`.

## Add content

1. Add the source to `data/sources.json`, with `checkedOn` set to `null`.
2. Open the source and read it. Then set `checkedOn` to the date.
3. Add the entry with the status `draft`.
4. Compare each claim with the source. Then set the status to `source-checked`.
5. Run the two checks.

## Publish

**Caution:** Do not publish the folder `research/cache`. It contains full texts from other sites, and some have copyright. The file `.gitignore` keeps it out of a Git repository.

The site needs only `index.html`, `css/`, `js/`, `data/`, `images/`, and `vendor/`. Any static host can serve them.

The workflow `.github/workflows/pages.yml` publishes these files on GitHub Pages after each push to `main`. In the repository settings, under "Pages", the source must be "GitHub Actions".
