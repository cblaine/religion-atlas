# Religion Atlas: Specification

- **Status:** Draft 1, for review
- **Date:** 2026-12-27
- **Name:** "Religion Atlas" is a working name.

## 1. Purpose

The Religion Atlas is an interactive web page about the history of the religions of the world. It shows how traditions started, split, merged, and influenced each other. It also shows where their stories, buildings, and teachings agree, and where they disagree.

The tool has four goals:

1. **Historical understanding.** The user can explain how the traditions developed and influenced each other.
2. **Shared wisdom.** The user can see common teachings and real disagreements.
3. **Personal search.** The user can record notes, reflections, and beliefs in private.
4. **Use by other people.** A first-time visitor can use the tool without help and can check its sources.

### 1.1 The tool succeeds if

After use of the tool, a visitor can answer these questions and name the evidence:

- Why are the Genesis flood and the Mesopotamian flood stories so similar?
- Why is the similarity between Egyptian and Mesoamerican pyramids a different type of similarity?
- Which traditions teach a form of the golden rule, and how do the forms differ?
- Where do Buddhism and Hinduism agree about rebirth, and where do they disagree about the self?

### 1.2 Not in scope

- The tool does not say which religion is true.
- The tool does not tell a user which religion to choose.
- The tool does not present fringe theories, such as lost civilizations, as explanations.
- Version 1 has no user accounts, server, database, comments, or AI chat.
- Version 1 has no full world map. A small location map in a detail page is possible later.

## 2. Principles

These principles apply to all design and content decisions.

1. **Similarity is not proof of contact.** Each connection shows its cause, its confidence, and its sources.
2. **Two accounts.** Each entry shows what the tradition says and what historians say. Neither account is a correction of the other.
3. **Equal weight.** Each comparison shows agreement and disagreement.
4. **Gaps are visible.** "Not researched" is different from "not found". The tool never shows an empty cell without a reason.
5. **No false precision.** Uncertain dates look uncertain.
6. **Traditions are not uniform.** The text says "many Christians" or "Theravada texts", not "all Christians" or "Buddhists think".
7. **Open content.** The tool includes sensitive content behind a warning. It does not remove it.

## 3. Decisions

| Topic | Decision |
|---|---|
| Main view | Timeline river |
| Connections | Cause, confidence level, and sources |
| Content depth | Two tiers: full depth and short entries |
| Work order | One thin slice through all features, then more depth |
| Accounts | Tradition and historians, side by side |
| Content source | AI draft, with sources that are opened and checked |
| Differences | Equal weight with agreements |
| Story page | Retelling, comparison, source text, and path |
| Personal features | Notes, saved items, reflection questions, belief map, guided paths |
| Hosting | Static website |
| Technology | HTML, CSS, JavaScript modules, D3, and JSON files. No build step. |
| Look | Illuminated atlas, light theme |
| Devices | Desktop and tablet first. Phones get a simpler list view. |
| Sensitive content | Include it behind a warning. Restrict nothing. |

## 4. Content scope

### 4.1 Tier 1: full depth

| Family | Traditions |
|---|---|
| Ancient Near East and Egypt | Mesopotamian, Canaanite, Egyptian |
| Iranian | Zoroastrianism |
| Abrahamic | Judaism, Christianity, Islam |
| South Asian | Hinduism, Buddhism, Jainism, Sikhism |
| East Asian | Confucianism, Taoism |
| European | Greek, Norse |
| Mesoamerican | Mesoamerican, with Maya and Aztec material identified separately |

This is 16 traditions. A complete Tier 1 entry has these parts:

- A summary, the two accounts of its origin, and a timeline of important events
- Its main branches
- Its main texts and practices
- Its answers to the large questions in section 4.4
- At least five stories or legends
- At least five checked sources

### 4.2 Tier 2: short entries

A Tier 2 entry has a summary, dates, a region, its links, and at least two checked sources. These are the first candidates:

- **Asia:** Shinto, Tibetan Bon, Chinese folk religion, Korean shamanism, Tengrism
- **Near East and Iran:** Manichaeism, Mandaeism, Yazidism, Druze, Baha'i Faith
- **Europe:** Roman, Celtic, Slavic, Finnish, modern Pagan movements
- **Africa and its diaspora:** Yoruba religion, Akan religion, Vodou, Candomblé, Santería, Rastafari
- **Americas:** Inca, Lakota, Haudenosaunee, Navajo
- **Oceania:** Aboriginal Australian traditions, Māori, Hawaiian
- **Modern movements:** Latter-day Saints, Cao Dai, secular humanism as a point of comparison

Do not combine different indigenous peoples into one "indigenous" entry.

### 4.3 Themes

A theme is an idea, story, structure, or practice that occurs in more than one tradition.

| Type | Themes |
|---|---|
| Stories | Great flood, creation, first humans, descent to the underworld, dying and returning figures, the hero and the monster, the end of the world |
| Ethics | Golden rule, care for the poor, peace and non-violence, honesty, control of desire, hospitality |
| Structures | Pyramids and stepped monuments, temples as sacred mountains, sacred direction |
| Practices | Pilgrimage, fasting, prayer and meditation, sacrifice, funeral rites |

### 4.4 Large questions

These questions show the real disagreements. The tool groups the answers. Some traditions have more than one answer.

1. Is there one God, many gods, or no creator god?
2. What is the basic human problem?
3. What is the final goal, and how does a person reach it?
4. What occurs after death?
5. Is there a permanent self or soul?
6. Did the world have a beginning, and will it end?
7. Where does religious authority come from?
8. Can more than one religion be true?
9. Why is there suffering?
10. When, if ever, is violence permitted?

## 5. The connection model

This model is the most important part of the tool. There are two groups of links.

### 5.1 Lineage links

These links connect one tradition to another tradition. The river always shows them.

| Type | Meaning | Example |
|---|---|---|
| `branch` | One tradition or branch separates from another | Protestant churches from Western Christianity |
| `emergence` | A new tradition starts in the context of an older one | Christianity from Second Temple Judaism |
| `influence` | One tradition changes another, but both continue | Buddhism and Taoism in China |
| `merge` | Traditions combine to make a new form | Vodou, from West African and Catholic elements |

### 5.2 Parallel links

These links connect two versions of a theme. The river shows them only for a selected theme or tradition.

| Cause | Meaning | Example to verify |
|---|---|---|
| `transmission` | The idea moved by contact or text | Mesopotamian flood stories to Genesis |
| `common-source` | Both come from an older shared source | Some Greek, Norse, and Vedic sky-god names and motifs |
| `independent` | Each culture developed it separately | Egyptian and Mesoamerican pyramids |
| `unknown` | The evidence does not support a decision | Many flood stories in distant cultures |

### 5.3 Confidence

Confidence applies to the stated cause, not to the quality of the similarity.

| Level | Rule |
|---|---|
| `strong` | Most specialists agree, and there is direct textual or physical evidence |
| `probable` | Many specialists agree, but the evidence is indirect |
| `disputed` | Specialists publish serious arguments for different causes |
| `speculative` | Few specialists support it, or the evidence is very weak |

A `disputed` link must include the main argument of each side. A link with no checked source cannot have a level above `speculative`.

### 5.4 Similarity record

Each parallel link also lists the specific elements that are the same and the elements that are different. The text must not say only "these are similar".

## 6. Views

### 6.1 River (home page)

**Layout**

- Time goes from left to right, from about 3500 BCE to the present.
- A short, separate band on the left shows earlier evidence, such as Göbekli Tepe. A clear break mark shows that its scale is different.
- Each tradition is a stream. Streams are in lanes by family.
- Related lanes are adjacent. For example, the Near Eastern, Abrahamic, and Iranian lanes are together.
- A stream starts with a soft edge if its origin is gradual or uncertain.
- A stream becomes thin and stops when a public tradition ends. A dashed stream shows a modern revival.

**Stream width**

Width shows geographic reach in three steps: local, regional, and multi-regional. It does not show the number of followers, because ancient estimates are not reliable. The legend must say this.

**Actions**

| Action | Result |
|---|---|
| Move the pointer to a stream, or focus on it | Highlight the stream and its lineage links. Show a short label. |
| Click a stream | Open the detail panel. Keep the river visible. |
| Double-click a stream | Expand its main branches. |
| Select a theme | Show a marker on each stream that has the theme, with the parallel links between them. |
| Click a link | Show the cause, the confidence, the elements, and the sources. |
| Scroll or pinch | Zoom in time. More events and branches appear. |
| Use the filters | Filter by family, theme, link cause, and confidence. |

**Limit on visual load**

The river must not show all parallel links together. If a selection has more than 40 links, show the strongest links and a control for the others.

### 6.2 Tradition page

The panel can expand to a full page. It has these sections, in this sequence:

1. Summary, dates, regions, and main branches
2. Origin: "The tradition says" and "Historians say", side by side
3. Important events
4. Main teachings, and the answers to the large questions
5. Stories and legends
6. Texts, practices, and places
7. Connections, in groups by cause
8. Sources and review status

### 6.3 Story page

1. **Retelling.** A short story in plain modern language. A label says: "This is a retelling, not scripture."
2. **Compare.** The user selects two to four versions. A table shows the shared elements.
3. **Source text.** Short passages from translations, with exact locations and links to the full text.
4. **Path.** A small timeline of possible movement between cultures. Each step has a confidence level.
5. **What differs.** The text explains the different meanings of the versions.
6. **Reflection.** One to three open questions.

Example elements for the flood: cause, divine warning, hero, vessel, animals, birds, landing place, sacrifice, and promise.

Each element has one of these states: `present`, `partial`, `absent`, `uncertain`, or `not-researched`.

### 6.4 Compare page

This page has two tabs with equal prominence:

- **Shared themes:** themes against traditions
- **Large questions:** the traditions in groups by their answers

Each theme has the sections "Where they agree" and "Where they disagree". The second section is mandatory.

### 6.5 Guided paths

A path is a sequence of 5 to 10 steps with short text. Each step moves the river or opens a page. The user can leave a path at any time and continue later.

The first paths are:

1. Follow the flood
2. Same shape, different reasons: pyramids and temples
3. One rule, many voices: the golden rule
4. The family of Abraham
5. From the Vedas to the Buddha

### 6.6 My Atlas

- **Notes:** plain text, attached to any entry
- **Saved items:** a list of entries with filters
- **Reflections:** answers to the questions on theme pages
- **Belief map:** see section 6.7
- **Export and import:** one JSON file with all personal data

### 6.7 Belief map

The user reads short statements, such as "Death is not the end of the person". The user marks each one as "I agree", "I am not sure", "I disagree", or "I want to explore this".

The map then shows each idea with the traditions that teach it, and the important differences between them.

- Do not show a score, percentage, rank, or "best match".
- Do not say "You are" followed by the name of a religion.
- For each idea, also show at least one tradition that disagrees.
- The user can change or delete an answer at any time.

### 6.8 Search, About, and first visit

- Search finds traditions, people, stories, themes, texts, and alternative names.
- The About page explains the method, the dates, the link causes, the confidence levels, and the use of AI.
- On the first visit, a short panel offers three choices: explore, start a path, or read how the tool operates.

## 7. Content and sources

### 7.1 Procedure for each entry

1. Find sources. Prefer academic books, university sites, museums, critical editions, and texts from the tradition.
2. Open each source. Confirm that it supports the claim.
3. Write the draft. Attach a source to each factual claim.
4. For each quotation, compare each word with the source. Record the translator, the edition, and the exact location.
5. Examine the text for neutral language and for broad statements about a full tradition.
6. Set the status.

### 7.2 Status

| Status | Meaning |
|---|---|
| `draft` | The text is not checked. The public site shows a clear "Unchecked draft" label. |
| `source-checked` | A person or an AI opened each source and confirmed the claims |
| `reviewed` | The owner of the project read and approved the entry |

A change to the facts in an entry returns it to `draft`.

### 7.3 Source rules

- Never write a quotation or citation from memory.
- Wikipedia is a method to find sources. It is not a final source for a disputed claim.
- Popular lists of the golden rule contain inexact and unsupported quotations. Check each quotation in an edition of the original text.
- For the account of a tradition, use sources from that tradition where possible.
- If sources disagree, show the disagreement.

### 7.4 Copyright

- Use full passages only from public-domain or openly licensed translations.
- If the only good translation has copyright, write a paraphrase and link to a legal source.
- An old translation can be public domain but inaccurate. Add a note if modern scholars reject its wording.
- Each image needs a recorded creator, source, and license.

### 7.5 Sensitive content

The tool does not exclude content because it is sensitive. It shows a warning first.

- An entry, a section, or an image can have a `sensitivity` record.
- The warning says what the content is, who objects to it, and why. It uses neutral language.
- The content stays hidden until the user selects "Show". "Do not show" is an equal choice.
- Do not download a sensitive image before the user selects "Show".
- Search results, previews, and direct links must also show the warning.
- The user can select "Always show content of this type". The browser stores this selection.

The types are `sacred-image`, `restricted-knowledge`, `human-remains`, `violence`, `sexual-content`, and `living-dispute`.

For `restricted-knowledge`, use only published material, and say if the community objected to the publication.

## 8. Data model

**Note, 2026-12-27:** The implementation differs from this section in some points. The file `religion-atlas/DECISIONS.md` lists them.

### 8.1 Files

```text
religion-atlas/
  index.html
  css/
  js/
    main.js            start and routes
    data.js            load and connect the data
    river/             scales, layout, drawing, interaction
    pages/             tradition, story, compare, my-atlas, about
    store.js           personal data
  vendor/              D3, with a fixed version and its license
  data/
    index.json         small records for the river and search
    links.json
    sources.json
    questions.json
    beliefs.json
    traditions/<id>.json
    themes/<id>.json
    paths/<id>.json
  images/
  tools/validate.mjs   data checks, with no dependencies
```

The page loads `index.json` and `links.json` first. It loads other files only when the user needs them.

### 8.2 Dates

- Use whole numbers. Negative numbers are BCE, so `-1500` is 1500 BCE.
- The number `0` is not permitted, because there is no year 0.
- `earliest` and `latest` give the range. If the date is exact, they are equal.
- `basis` is `historical` or `traditional`. Only historical dates set positions in the river.

```json
{ "earliest": -1500, "latest": -1000, "basis": "historical", "label": "c. 1500–1000 BCE" }
```

### 8.3 Tradition

```json
{
  "id": "judaism",
  "name": "Judaism",
  "otherNames": [],
  "tier": 1,
  "family": "abrahamic",
  "start": { "earliest": -1000, "latest": -400, "basis": "historical", "label": "gradual, first millennium BCE" },
  "end": null,
  "reach": [{ "from": -1000, "level": "local" }],
  "summary": "",
  "origin": {
    "tradition": [{ "text": "", "sourceIds": [] }],
    "historians": [{ "text": "", "sourceIds": [] }]
  },
  "branches": [],
  "events": [],
  "answers": [{ "questionId": "after-death", "text": "", "variation": "", "sourceIds": [] }],
  "sensitivity": null,
  "status": "draft"
}
```

### 8.4 Theme

```json
{
  "id": "great-flood",
  "type": "story",
  "name": "The great flood",
  "elements": [{ "id": "birds", "name": "Birds sent to find land" }],
  "versions": [
    {
      "id": "flood-genesis",
      "traditionId": "judaism",
      "title": "Noah",
      "date": { "earliest": -900, "latest": -400, "basis": "historical", "label": "first millennium BCE" },
      "retelling": "",
      "passages": [{ "text": "", "locator": "Genesis 8:6-12", "translation": "", "rights": "public-domain", "sourceId": "" }],
      "elements": { "birds": { "state": "present", "note": "", "sourceIds": [] } },
      "status": "draft"
    }
  ],
  "coverage": { "sikhism": "not-researched" },
  "agree": "",
  "disagree": "",
  "reflection": [],
  "status": "draft"
}
```

`coverage` gives the state for each Tier 1 tradition that has no version.

### 8.5 Link

```json
{
  "id": "flood-mesopotamia-genesis",
  "group": "parallel",
  "from": "flood-gilgamesh",
  "to": "flood-genesis",
  "themeId": "great-flood",
  "cause": "transmission",
  "confidence": "strong",
  "directed": true,
  "same": ["vessel", "birds", "sacrifice"],
  "different": ["cause of the flood", "number of gods"],
  "explanation": "",
  "arguments": [],
  "sourceIds": [],
  "status": "draft"
}
```

A lineage link uses `"group": "lineage"` and a `type` from section 5.1 in place of `cause`. Its `from` and `to` values are tradition or branch IDs. If the direction is not known, `directed` is `false`.

### 8.6 Source

```json
{
  "id": "",
  "type": "book",
  "perspective": "academic",
  "title": "",
  "authors": [],
  "year": null,
  "url": "",
  "locator": "",
  "checkedOn": null,
  "checkedBy": null
}
```

`perspective` is `academic`, `tradition`, or `reference`.

### 8.7 Personal data

- Store it in `localStorage`, under one key with a schema version.
- Never put notes, reflections, or beliefs in a URL.
- Do not send personal data to any server. Do not add analytics.
- Examine imported files, and show all notes as plain text. This prevents script injection.
- Before an import replaces data, ask the user to replace or combine it.
- Tell the user that the browser can delete local data. Recommend an export.

### 8.8 Data checks

`node tools/validate.mjs` must fail if:

- An ID is not unique, or a reference does not resolve.
- A date is `0`, or `earliest` is after `latest`.
- A `source-checked` or `reviewed` entry has a claim with no checked source.
- A link does not obey the confidence rules in section 5.3.
- A quotation has no location, translation, or rights value.
- An image has no license.
- A theme does not have the "disagree" section, or a Tier 1 tradition has no coverage state.

These checks find missing data. They cannot confirm that a claim is true.

## 9. Design

### 9.1 Look

- Warm paper background, dark ink text, and thin map lines
- Serif type for headings and long text, and a clear sans-serif type for labels
- One ink color for each family, and different tints for its traditions
- Small ornaments only in headings. Do not use ornaments from one religion to represent all.
- Local font files, with support for Hebrew, Arabic, Devanagari, Gurmukhi, and Chinese text

### 9.2 Link appearance

Do not use color alone to show meaning.

| Property | Appearance |
|---|---|
| Cause | Color, plus a small icon and a text label |
| Confidence | Solid line for strong, long dashes for probable, short dashes for disputed, dots for speculative |
| Direction | An arrow, only if the direction is known |

### 9.3 Accessibility

- Meet WCAG 2.2 level AA.
- The user can do all actions with a keyboard.
- An HTML list gives the same information as the river to screen readers.
- Obey the browser setting for reduced motion.
- Use correct `lang` and `dir` values for original text.

### 9.4 Small screens

If the screen is less than 768 pixels wide, show a vertical timeline list in place of the river. All detail pages and personal features stay available.

## 10. Technical requirements

- Support the current versions of Chrome, Edge, Firefox, and Safari.
- Use SVG for the river. Change to Canvas only if tests show a performance problem.
- Use hash routes, such as `#/theme/great-flood`, so that shared links operate on a static host.
- Keep D3 in the project. Do not load code, fonts, or images from other sites at run time.
- During development, use a local server, such as `python -m http.server`. Browsers block JSON files on pages that open directly from disk.
- If a data file does not load, show a clear error and a "Try again" button.

**Performance targets**

- The river is usable in less than 2 seconds on a typical home connection and laptop.
- The data for the first view is less than 300 KB, compressed.
- Zoom and movement stay smooth with 50 streams and 40 visible parallel links.

## 11. Phases

### Phase 0: river prototype

Use approximate data for the 16 traditions. Test the lanes, the time scale, and the zoom.

**Complete when:** a new user can name two traditions that came from an older one, without help.

### Phase 1: the thin slice

- River, tradition panel, story page, Compare page, link details, and About page
- Three themes across all 16 traditions: great flood, golden rule, and pyramids
- Three guided paths, notes, saved items, reflections, and export
- Sensitivity warnings, search, the phone view, and the data checks
- Short summaries and the two origin accounts for each Tier 1 tradition

**Complete when:**

- All content in the slice has the status `source-checked`.
- Each theme has a coverage state for all 16 traditions.
- The first three questions in section 1.1 have clear answers in the tool.
- All data checks pass.

### Phase 2: large questions and beliefs

- The 10 large questions for all 16 traditions
- The belief map
- The themes of creation, the underworld, the end of the world, and care for the poor
- The other two guided paths

**Complete when:** all four questions in section 1.1 have clear answers in the tool.

### Phase 3: depth

Complete the Tier 1 entries, one family at a time: Near Eastern, Abrahamic, and Iranian first, then South Asian, East Asian, European, and Mesoamerican.

### Phase 4: breadth

Add the Tier 2 entries, the other themes, and possibly location maps.

## 12. Research leads for Phase 1

**These leads are not checked. They come from general knowledge and are not content for the site.** Section 7.1 applies to each one.

### 12.1 Great flood

| Tradition | Lead |
|---|---|
| Mesopotamian | Atrahasis, the Eridu Genesis (Ziusudra), Gilgamesh tablet XI |
| Judaism, Christianity | Genesis 6-9, and later Christian interpretation |
| Islam | Nuh in the Qur'an, including surahs 11 and 71 |
| Hinduism | Manu and the fish, in the Shatapatha Brahmana and later texts |
| Greek | Deucalion and Pyrrha |
| Zoroastrianism | Yima and the great winter: a partial parallel, not a flood |
| Norse | The flood of Ymir's blood, and Bergelmir |
| Mesoamerican | The flood in the Popol Vuh, and the Aztec "suns". Examine possible Christian influence on colonial-era texts. |
| Confucianism | Yu controls the flood: a different type of story, about work and government |
| Egyptian | Usually described as without a close equivalent. Verify the exceptions. |
| Others | Not researched |

### 12.2 Golden rule

| Tradition | Lead |
|---|---|
| Confucianism | Analects 15.24 (15.23 in some editions) |
| Judaism | Leviticus 19:18, and Hillel in Shabbat 31a |
| Christianity | Matthew 7:12, Luke 6:31 |
| Islam | The hadith about love for a brother, in Bukhari and Muslim |
| Hinduism | Passages in the Mahabharata. Popular citations often differ. |
| Buddhism | Dhammapada 129-130, Udanavarga 5.18 |
| Jainism | Passages in the Sutrakritanga and the Acaranga Sutra |
| Zoroastrianism | Dadestan-i Denig, Shayast-na-Shayast |
| Others | Not researched. Do not use a popular list as evidence. |

Compare the positive form ("do") with the negative form ("do not do"). Also compare who is included: a neighbor, a fellow believer, all people, or all living things.

### 12.3 Pyramids and stepped monuments

| Culture | Lead | Main purpose to verify |
|---|---|---|
| Egypt | Djoser, then Giza, third millennium BCE | Royal tomb |
| Mesopotamia | Ziggurats, such as the one at Ur | Temple platform |
| Mesoamerica | Teotihuacan, Maya sites, Tenochtitlan | Temple platform, sometimes with tombs |
| Java | Borobudur, about the 9th century CE | Buddhist monument and pilgrimage |
| Peru | Caral, third millennium BCE | Ceremonial platform |

The main lesson to test: a wide base and a narrow top is a stable method to build high. A similar shape can thus occur without contact. The shared idea of a sacred mountain needs its own evidence.

## 13. Risks

| Risk | Response |
|---|---|
| AI writes false facts or citations | The source procedure, status labels, and a review of the most disputed entries by the owner |
| Too much content stops the project | Phase 1 has only three themes. Each phase gives a usable tool. |
| The river becomes too complex | Parallel links appear only after a selection. Phase 0 tests the layout early. |
| The tool makes religions look too similar | The "disagree" section is mandatory |
| Members of a tradition find the content offensive | Two accounts, neutral text, and warnings that give the reason. Some people will still object, because the tool restricts nothing. |
| The boundaries of a "religion" are not clear | The About page explains the limits. Soft edges and branches show gradual change. |
| The user loses personal notes | Export, import, and a clear message |

## 14. Open decisions

None of these prevents the start of Phase 0.

1. What is the final name?
2. Which host will the project use? The default is GitHub Pages.
3. Will the public site include `draft` entries with a label, or hide them? The default is to show them with a label.
4. How will visitors report errors? The default is a link to the issue page of the repository.
5. Will an expert or a member of each tradition review the content? This is recommended before wide publicity.
