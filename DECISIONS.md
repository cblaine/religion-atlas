# Decision log

These are decisions that Claude made during the implementation, on 2026-12-27. Review them when you have time. The decisions from the interview are in section 3 of the specification.

## Please review these first

| # | Decision | Reason | To change it |
|---|---|---|---|
| 1 | Draft content is visible, with the label "Unchecked draft" | This is the default in section 14 of the specification | Tell Claude to hide drafts |
| 2 | Many historical claims use Wikipedia as a reference source | Britannica and some museum sites refuse automatic access, and I did not go around that | Add specialist books to `data/sources.json` |
| 3 | The connection between Zoroastrianism and Judaism has the level "speculative" | No opened source supported a higher level. Many scholars discuss this influence, so it needs research. | Add a source, then change `data/links.json` |
| 4 | The historical painting of Muhammad is included behind a warning | You asked for all content, with a warning for sensitive content | Remove `image` from `data/traditions/islam.json` |
| 5 | The positions of the streams use the dates of historians | The specification says this. Believers can disagree with some of them. | See the About page for the explanation |
| 6 | The groups in "Large questions" are simple | A tradition with several answers appears in several groups, but each group still hides variation | Edit `data/questions.json` |

## Second request: more themes and the Bible stories

You asked for all additional themes, and for all Bible stories that overlap with other cultures.

- **51 new themes.** The atlas now has 58 themes in 10 groups. The list has no natural end, so I selected the parallels that reference works describe.
- **85 Bible passages** are on the new page "Bible stories". They are not the full Bible.
- **Stories without a theme.** I looked for a parallel to the burning bush and to Judith, but my sources had no good one. Esther has only a short note, because the parallel with Ishtar and Marduk is disputed.
- **Method of the check.** The AI opened each source. A program compared all quotations with the source texts. The AI then compared the doubtful claims with the sources, and corrected the errors that it found. It did not compare each sentence.
- **Wikipedia.** Many new themes use Wikipedia for the history, and old translations for the quotations. A specialist can find errors that these sources contain.
- **Dates.** Most new dates have the label "Date not checked".
- **"Not researched"** is the state for a tradition that has no version in a theme. The state "absent" is only for texts that I checked.
- **New warning.** The category "a wish to die or a chosen death" is new. Some stories, such as the Egyptian dispute with the soul, need it.
- **Compare page.** The table shows one group at a time, because 58 columns are not readable.

## Third request: Gnosticism, Enki, and Enlil

You asked for Gnosticism and for the religion of Enki and Enlil.

- **Enki and Enlil** are gods of Sumer. The atlas already had this religion with the name "Mesopotamian religion". The new name is "Sumerian and Mesopotamian religion". I did not make a second stream for Sumer, because the same gods continue in Akkad, Babylon, and Assyria.
- **Gods and main figures.** This section is new. Only the Mesopotamian page and the Gnosticism page have it now.
- **The Anunnaki.** The page names the claim of Zecharia Sitchin about visitors from another planet, and says that historians reject it. The atlas does not use it as a connection.
- **Gnosticism is one stream,** although it was a group of movements and some scholars reject the name. The page says this.
- **Manichaeism and Mandaeism** stay separate short entries. The connection between Gnosticism and Mandaeism has the level "disputed".
- **The God of Genesis.** Some Gnostic texts call the God of Genesis ignorant or evil. A note behind a warning explains this.
- **Three new themes** in a new file, `data/theme-sets/gods.json`. The atlas now has 61 themes, 47 traditions, and 86 Bible passages.
- **Enki and Sophia.** The similarity between these two stories has the level "speculative". I found no evidence of contact.

## Fourth request: common threads

You asked for a visual of the most common threads among the most religions.

- **Two groups with separate rankings.** Broad beliefs have an answer for all 17 full traditions. Themes have many "not researched" cells. One ranking for both would not be fair.
- **The four broad beliefs** are my selection, from the answers to the large questions. They are unchecked drafts.
- **The count** contains only the 17 full traditions. The 30 smaller entries have no full research, so they appear only in the text of a thread.
- **The numbers are a minimum for the themes.** I looked for the flood in more traditions than for other themes, and this helps its rank.

## Fifth request: the "Not researched" places

You asked for a pass to start filling the "Not researched" places.

- **Result.** 83 places have an answer now: 66 new versions and 17 notes. Of 1,037 places (61 themes and 17 full traditions), 633 are still "Not researched".
- **Selection.** I started with the 17 themes that many religions share. The other themes are mostly special stories, such as the plagues, and many traditions probably have no version of them.
- **A version or a note.** A tradition gets a version only if the story or idea is really there. If it has only a related form, the state is "partial" with a note. If it gives a different answer, the state is "absent" with a note.
- **Counts.** Only versions count as a knot on "Common threads". A "partial" place shows the sign ~ and does not count.
- **Sources.** I opened a source for each new version. Many of them are Wikipedia articles, so a specialist can still find errors.
- **Weak versions.** The versions for Li Hong, the Aztec fast, and Danel use short passages. The Sikh and Gnostic versions of the golden rule are near to the rule, but not the same.
- **No good source.** I found too little for the births of Laozi and Guru Nanak, so I did not write them.
- **Earlier gaps.** Four creation versions had no answer about people or about the split of heaven and earth. They have it now.

## Sixth request: GitHub

You asked for a Git repository and a GitHub page, and you made the repository public.

- **Only the site files** go to the GitHub page. The documents and the tools stay visible in the repository.
- **The downloaded texts** in `research/` are not in the repository, because some have copyright.
- **No license.** The repository has no license for your own work. This is your decision.

## Seventh request: more "Not researched" places

You asked for more answers in the themes.

- **Result.** 166 more places have an answer: 148 new versions and 18 notes. Of 1,037 places, 467 are still "Not researched" (633 before).
- **Sources.** I added 111 sources: 108 Wikipedia articles and 3 suras of the Qur'an. I compared the main details of the new texts with these sources, and I removed claims that I could not find.
- **Dates.** Many dates of the new versions come from general knowledge. The page shows "Date not checked" for them.
- **Loose matches.** Some versions are near to the theme, but not the same. Examples are the Eight Immortals (they cross the sea) and Kirta (one visit to a shrine). The sign "~" in the table and the notes show this.
- **Links.** I added only four links. In each case, the later text uses the older text directly. The other new versions have no link, because I did not research a connection.
- **Remaining places.** Most are special stories, such as the wise judge or the plagues. I did not write "absent" without a source.

## Eighth request: the gaps on the Compare page

You asked me to look at the Compare page, because it shows the gaps clearly.

- **Result.** 141 more places have an answer: 97 new versions and 44 notes. Of 1,037 places, 326 are still "Not researched" (467 before).
- **Reasons in the table.** A cell with "Partial", "Not found", or "Uncertain" now opens and shows the reason. Before, the reason was only on the page of the theme.
- **Colors in the table.** "Partial" has its own color. Only an open place has the striped background.
- **Caption.** "Not researched" now means "no checked answer yet". For some open places I searched, but I found no good source.
- **Sources.** I added 75 sources: 54 Wikipedia articles and 21 texts of the Bible and the Qur'an. There are 34 new quotations.
- **Links.** I added six links. In five of them, the later text names the older story directly. The link from Exodus to Revelation 16 is "probable", because Revelation does not name its source.
- **Judge Bao** stays in the row of Chinese folk religion, because the play is there. Confucianism has only a note.
- **Loose matches.** Some versions are near to the theme, but not the same. Examples are Jesus and the first stone (a wise judgment without two mothers) and Nezha (the dragons are partly right).
- **Remaining places.** Most belong to the Canaanite, Jain, Sikh, Gnostic, Confucian, and Taoist rows. I did not write "absent" without a source.

## Ninth request: more content and new tools for comparison

You asked for anything that helps people understand and compare the religions, and for the remaining gaps. You asked for local work only, so I made no commit and no push.

- **Learn.** This section is new. It has 38 common claims, 32 words, 16 shared figures, 11 teachers, 39 feasts, 20 theories, and a quiz. In the navigation, "Learn" replaces "Guided paths". The paths are now a part of "Learn".
- **Guided paths.** Eight paths are new. There are 16 now.
- **Daily life.** The Compare page has nine new questions for the 17 full traditions, such as birth, food, and death. An answer without a source has the label "No source yet".
- **Two religions.** You can select two traditions. There are 24 written comparisons. The other pairs show only the tables.
- **The number table** counts shared groups of answers. It does not measure how near two religions are, and the page says this.
- **13 new themes** are in two new groups: "Beings and symbols" and "The inner way".
- **The gaps.** All 1,258 places (74 themes and 17 full traditions) have an answer now. In the last pass, 367 places were open. They got 48 new versions, 153 notes, and 166 places with only a search.
- **"Not found" after a search.** This changes an earlier decision. Before, I left a place open if I had no source. Now a program searches the sources of the tradition for key words, and I looked at short parts of the first results. If I found nothing, the place says "Not found", and the note explains the search. This is weak evidence: the themes can exist in other texts.
- **"Uncertain" without a source.** For four places I know a possible story only from general knowledge. The note says this.
- **Where I would look first for errors:** the 166 searched places. The sources were few for the Canaanite, Jain, and Gnostic rows.
- **Loose matches.** Some new versions are near to the theme, but not the same. Examples are Telemachus (the father is lost, not the son), King Domalde (three years, not seven), and Ishtar (a goddess, not the wife of a master).
- **Dates.** The dates of the new versions in the last pass have the label "Date not checked".
- **Wikipedia.** Most new sources are Wikipedia articles.

## Tenth request: dark mode

- **Start.** The site follows the setting of the device. The button in the header changes the mode, and the browser remembers the choice.
- **Colors.** The dark mode has its own nine family colors. Adjacent lanes pass the color-vision test and the contrast test.
- **Print.** A printed page always uses the light colors.

## Eleventh request: uncertain early dates

A reader wanted the river to show the uncertainty of early dates better.

- **Uncertain start.** A striped part shows the full range of possible dates. Before, the stream was only thin there, and it looked like a small religion.
- **Gradual start.** The stream still grows from thin to wide, but only if the steps are known.
- **Older roots.** Three dots and a question mark stand before the stream. Their length has no scale.
- **Stories.** If you select a theme, a bar shows the possible time of each story.
- **Review this.** I selected the traditions for `gradualStarts` and `olderRoots` in `data/index.json` from the date labels of the atlas. All others are "uncertain". The ranges did not change.

## Twelfth request: the ram of Daniel, and more overlaps with the Bible

You asked for the ram in Daniel 8, and for other Bible passages that overlap with other cultures. I went through the books from Genesis to Revelation.

- **22 new themes.** They are in `kingdoms.json`, `signs.json`, and `nearness.json`. There are 96 themes now.
- **The Bible page** has 163 passages (86 before) and four new books: 2 Samuel, Ezra, Jeremiah, and Lamentations. 22 passages have only a short text, because one or two parallels do not make a theme.
- **The horns.** In Daniel 8, the two horns belong to Persia, and Alexander is the goat. In the Syriac legend and possibly in the Qur'an, they belong to Alexander. The Learn page and the kingdoms theme show this change.
- **The link from Daniel to the Qur'an** has the level "disputed". It goes through the Syriac legend. It is about sura 18, but the version for Islam in this theme is mainly about sura 30. A theme can have only one version for each tradition.
- **The date of Daniel.** The text gives the view of most historians (2nd century BCE) and the view of many believers (6th century BCE).
- **The gaps.** The 22 themes have an answer for all 17 full traditions. 106 of these answers say only that a search found nothing. This is weak evidence.
- **Not used.** I found no good evidence for these ideas, so they are not in the atlas: a Gilgamesh parallel for the cord in Ecclesiastes 4:12, and a city taken after seven days in the story of Kirta.
- **Sources.** Most new sources are Wikipedia articles. Most new dates have the label "Date not checked".
- **Where I would look first for errors:** links with the level "probable", and themes with many different kinds of texts, such as "The ladder between earth and heaven".
- **Older facts files.** 48 of their patterns do not match the downloaded texts. I did not examine these in this request.

## Content

- **Status for each section.** The origin accounts can be source-checked while the rest of a tradition page is a draft. The page shows a label for each part.
- **Dates from general knowledge.** Many story dates did not come from an opened source. The page shows "Date not checked".
- **Connections without a source** always have the level "speculative" and the status "draft".
- **Paraphrase for texts with copyright.** The Popol Vuh translation of 1950 is not quoted. The page links to it.
- **Quotations.** A program compared all 318 quotations with the downloaded sources, word by word.
- **Old translations.** Most quotations come from old public-domain translations. Some of their words are not modern.
- **Empty cells.** I did not fill them from memory. See the ninth request for the meaning of "Not found".
- **One source** is in the list, but no entry uses it. It has no "opened" date.
- **Secular humanism** is a point of comparison on the About page. It is not a stream.

## Data format: differences from the specification

- All theme files load at the start. The river needs their dates and markers. All data files together are about 1.2 MB without compression.
- The new themes use a short format. The README explains it.
- The text of each short entry is in `index.json`, because one small file for each entry has no advantage.
- Element states are short strings, such as `"present | Mount Nisir"`.
- The answers to the large questions are in `questions.json`, not in the tradition files. Thus one file shows one full comparison.
- All guided paths are in one file, `paths.json`.
- Sources have no `checkedBy` field. An AI opened all of them, and the About page says this.

## River

- The 30 short entries are hidden at the start. A checkbox shows them. The first view stays easy to read.
- The mouse wheel moves the page. Ctrl and the wheel, or a pinch, changes the zoom. If the wheel changed the zoom, the page could not move.
- Events appear when the zoom is 2.5 or more.
- Key B shows or hides the branches of a stream. This is the keyboard equivalent of a double-click.
- The filters and the open branches stay when you go to another page, but not after a reload.
- After a zoom, a small arrow next to a name shows that the stream is earlier or later than the visible period.
- The nine family colors pass a color-vision test between adjacent lanes, but with a small margin. Each lane and stream also has a text name.

## Technical

- No external requests occur at run time. The page also has a security policy that blocks other servers.
- There are no fonts for Hebrew, Arabic, Devanagari, Gurmukhi, or Chinese, because the atlas has no text in the original scripts yet. The specification asks for them.
- Notes save half a second after you stop, and also when you leave the page.
- If an import has a different note for the same entry, "Combine" keeps both texts.
- The export does not contain the settings for sensitive content. Thus a file cannot switch off your warnings.

## Not done

- No expert and no member of a tradition reviewed the content.
- I tested only in Chrome. Firefox and Safari are not tested.
- I did not test with a real screen reader.
- **Phase 3 (depth) is partly complete.** Each of the 17 full traditions has a page, but few have five or more stories. Most text about teachings, branches, and practices is a draft.
- **Phase 4 (breadth) is partly complete.** The 30 short entries exist, but all are drafts.
