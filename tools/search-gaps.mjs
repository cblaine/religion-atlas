// Searches the downloaded sources of a tradition for the key words of each theme that is still open.
// Usage: node tools/search-gaps.mjs [tradition ...]
// The result is a help for the author: a hit is not proof, and no hit is not proof of absence.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { json, readAll, root } from './data.mjs';

const WORDS = {
  'heaven-and-earth-apart': 'separat\\w+ (the )?(sky|heaven|earth)|(sky|heaven)s? and (the )?earth (were|was) (one|joined|together)|pillars? of (the )?(heaven|sky)',
  'people-from-clay': '\\bclay\\b|from (the )?dust|\\bpotter',
  'first-garden': 'first (man|couple|human|people)|paradise|golden age',
  'rival-brothers': '(kill|murder|slew|slay|fought|rival)\\w* (his|her|their|the) (\\w+ )?brother|two brothers',
  'long-lived-ancestors': '(lived|life ?span|reigned|ruled|age)[^.]{0,40}(hundred|thousand|\\d,000|[1-9]\\d\\d) ?years',
  'sons-of-god-and-giants': '\\bgiants?\\b',
  'great-flood': '\\b(flood|deluge)\\b',
  'confusion-of-languages': '(all|many|different|one|confus\\w+) (the )?(languages?|tongues)',
  'strangers-at-the-door': 'hospitality|\\bguests?\\b|stranger',
  'do-not-look-back': 'look(s|ed|ing)? (back|behind)',
  'sacrifice-of-a-child': '(sacrific|offer|kill)\\w* (his|her|their|the|a)? ?(own )?(\\w+ )?(son|child|daughter)',
  'false-accusation': 'false(ly)? accus|accus\\w+ (him|her) (of|falsely)|seduc',
  'seven-years-of-hunger': 'famine|drought',
  'child-in-danger': '(infant|baby|child)[^.]{0,60}(hid|abandon|expos|danger|river|protect)',
  plagues: 'plague|epidemic|pestilence|smallpox',
  'waters-part': '(waters?|sea|river)[^.]{0,30}(part(ed|s)\\b|divid|split|opened)|cross\\w* the (sea|river|ocean)',
  'animal-that-speaks': '(bird|animal|horse|parrot|deer|serpent|snake|ox|cow|fish|swan)s? (spoke|speaks?|said|says|told|talk)',
  'sun-stands-still': 'sun (stood|stand|stop|stay|halt)|(stop|halt)\\w* the sun|eclipse',
  'strong-hero': 'superhuman|great strength|strongest|wrestl',
  'giant-slain': '(slay|slew|kill|defeat)\\w* (a|the)( \\w+)? (giant|ogre|demon|monster)',
  'wise-judge': '\\bjudges?\\b|verdict',
  'ascent-to-heaven': 'ascen(d|t|s)\\w*',
  'swallowed-by-a-fish': 'swallow',
  'god-who-helps': '(protect|sav|rescu)\\w+ (the )?(people|human|mankind|humanity|devotee|him)',
  'gods-divide-the-world': '(cardinal|four) (direction|quarter)s?|divid\\w+ the (world|earth|universe)|nine provinces',
  'divine-council': 'council|assembly of (the )?gods|court of heaven|heavenly court',
  'dragon-of-the-sea': 'dragon|sea serpent',
  'fallen-star': '(cast|thrown|fell|fall|expelled)[^.]{0,20} (from|out of) (heaven|paradise)|\\brebel',
  'hymn-to-the-sun': '(hymn|pray\\w*|worship\\w*|salut\\w+)[^.]{0,40}\\bsun\\b',
  'the-one-who-will-come': 'messiah|savio(u)?r|will (return|come|be born)|future (king|buddha|teacher|ruler)',
  'messengers-and-guardians': 'messenger|\\bangels?\\b|guardian',
  trickster: 'trick(s|ed|ster)?\\b|disguis',
  'great-mother': 'mother goddess|great mother|\\bmother of',
  'tree-of-the-world': '(sacred|world|cosmic|holy) tree',
  'holy-fire': '(sacred|holy|eternal|ritual) (fire|flame)|\\blamps?\\b',
  'call-of-the-prophet': 'prophe|\\bseer\\b|vision',
  'one-with-the-divine': 'mystic|union with|unity with|one with',
  'leave-the-world': 'ascetic|hermit|\\bmonks?\\b|celiba',
  'the-holy-name': '(holy|sacred|secret|divine) name|name of (god|the god)',
  'levels-of-heaven': '(three|seven|nine|thirteen|highest|levels? of) (heavens?|skies)',
  'images-of-the-divine': '\\bidols?\\b|statue|images? of',
  'righteous-sufferer': 'innocent|undeserved|(suffer\\w*)[^.]{0,40}(just|righteous|why)',
  'wisdom-sayings': 'proverb|maxim|advice|instruction',
  'enjoy-your-days': 'enjoy|pleasure|merry',
  'love-songs': 'love (song|poem|poetry|story)|romance|\\blovers?\\b',
  'ages-of-metal': '\\b(ages|age of|yuga|golden age|iron age)\\b',
  'miraculous-birth': '(miracul|virgin|conceiv)\\w*[^.]{0,40}(birth|born|child)|birth of',
  'temptation-of-the-holy-one': 'tempt',
  'wonders-of-water-and-food': 'walk\\w* on (the )?water|multipl\\w+|food for|miracle',
  'lost-son': '(lost|missing|long-lost|estranged) (son|child)|father (and|did not) ',
  'good-shepherd': 'shepherd|herdsm[ae]n|cowherd',
  'death-and-return': '(dies|died|dead|death)[^.]{0,40}(return|revive|resurrect|again)',
  'raising-the-dead': '(rais|bring|brought|restor)\\w* [^.]{0,30}(dead|back to life|to life)|resurrect|revive',
  'judgment-of-the-soul': 'judg\\w+[^.]{0,30}(soul|dead)',
  'tree-of-life': 'tree of life|elixir|immortality',
  'end-of-the-world': 'end of (the )?(world|time|age)|apocaly|eschatolog',
  'holy-mountain': 'mount(ain)?s?\\b',
  'temple-inner-room': 'holy of holies|sanctuary|sanctum|inner (room|chamber)|main hall',
  pyramids: 'pyramid|\\bmounds?\\b|ziggurat|stupa',
  'prayer-and-direction': '\\bpray(s|er|ers|ed)?\\b',
  'ritual-washing': '\\b(ablution|purif|wash|bath)\\w*',
  fasting: '\\bfast(s|ed|ing)?\\b|abstain|abstinence',
  pilgrimage: 'pilgrim',
  scapegoat: 'scapegoat|(remove|transfer|carry|carries|drive|expel)\\w*[^.]{0,30}(sins?|evil|impurit|guilt)',
  'golden-rule': '(would|do) not (want|wish|like|do)[^.]{0,30}(others|you|yourself)|love (your|thy) neighbo',
  'care-for-the-poor': '\\bpoor\\b|orphan|widow|charity',
  'law-from-a-god': '\\blaws?\\b',
  'peace-not-revenge': 'forgiv|reveng|non-?violence|peace',
  'truth-and-honesty': '\\b(truth|lies?|lying|honest\\w*|oath)\\b',
  'control-of-desire': 'desire|moderation|self-control|greed',
  'kingdoms-rise-and-fall': '(prophe\\w+|predict\\w*|foret\\w+|vision)[^.]{0,80}(king|empire|kingdom|dynast|ruler)',
  'king-as-son-of-god': '(king|emperor|ruler|pharaoh)s?[^.]{0,50}(divine|son of (a )?god|descend\\w+ (from|of) (the )?(god|sun))',
  'treaty-with-god': 'covenant|treaty|\\bvows?\\b|swear|\\boaths?\\b',
  'debts-forgiven': '\\bdebts?\\b|usury|lend(ing|er)|(free\\w*|releas\\w*) (the |his |their )?slaves',
  'lament-for-the-city': '(destr\\w+|fall|sack\\w*) of (the )?(city|temple|capital|Troy|Ur)|\\blament',
  'deadly-letter': '\\bletter\\b[^.]{0,80}(kill|death|execut)',
  'dreams-from-god': '\\bdream(s|t|ed)?\\b',
  'contest-of-powers': '\\b(contest|debate|duel|competition)\\b|magician|sorcerer',
  'fire-that-does-not-burn': '(unharmed|unhurt|unburnt|not (be )?burn\\w*)|ordeal|through (the )?fire',
  'prison-doors-open': 'imprison|\\bprison\\b|shackle|\\bchains\\b',
  'shining-face': '\\bhalo\\b|radian|shone|nimbus|aureole',
  'healing-snake': '\\b(snake|serpent|naga|cobra)s?\\b',
  'driving-out-spirits': 'exorc|evil spirit|possess(ed|ion) by',
  'ladder-to-heaven': '\\b(ladder|stairway|staircase|bridge)\\b',
  'child-after-long-waiting': 'childless|barren|no (children|son|heir)|(pray\\w*|wish\\w*) for a (son|child)',
  'wrestling-with-a-god': 'wrestl',
  'god-of-the-storm': '\\b(thunder|storm|lightning|rain god|god of rain)',
  'wisdom-beside-god': '(goddess|personif\\w+|god|deity) of (\\w+,? )?(and )?(wisdom|knowledge|learning)',
  'rivers-of-paradise': '(four|sacred|holy) rivers?|rivers? of (paradise|heaven|life)',
  'wise-child': '(child|boy|girl|infant|aged? (of )?(five|six|seven|eight|ten|twelve))[^.]{0,60}(wis\\w+|learn\\w*|teach\\w*|genius|knowledge)',
  'one-body-many-parts': '(one|single|cosmic|same) (body|man|person)|limbs?|parts? of (the|a) body',
  'born-a-second-time': 'initiat|reborn|second birth|new life|rite of passage'
};

const data = await readAll();
const ids = new Map(data.index.traditions.filter((t) => t.tier === 1).map((t) => [t.id, new Set()]));
const collect = (x, into) => { // Takes each source ID from a record of any form.
  if (typeof x === 'string') { if (known.has(x)) into.add(x); } else if (x && typeof x === 'object') for (const y of Object.values(x)) collect(y, into);
};
const known = new Set(data.sources.map((s) => s.id));
for (const th of data.themes) for (const v of th.versions) if (ids.has(v.traditionId)) collect(v.sourceIds, ids.get(v.traditionId));
const daily = await json('daily.json');
for (const q of daily.questions ?? daily) for (const [t, a] of Object.entries(q.answers ?? {})) if (ids.has(t)) collect(a, ids.get(t));
for (const [t, set] of ids) collect(await json(`traditions/${t}.json`).catch(() => null), set);

const only = process.argv.slice(2);
for (const [t, set] of ids) {
  if (only.length && !only.includes(t)) continue;
  const texts = [];
  for (const id of set) {
    const raw = await readFile(path.join(root, 'research', 'cache', `${id}.txt`), 'utf8').catch(() => '');
    let s = raw.split('\n').filter((l) => !/"wt"|mw-parser|\{\{/.test(l)).join(' ').replace(/\[\d+\]/g, '').replace(/\s+/g, ' ');
    if (id.startsWith('wiki-')) s = s.replace(/^.*?From Wikipedia, the free encyclopedia/, '').replace(/ References \[edit\].*$/, '');
    if (s) texts.push([id, s]);
  }
  console.log(`\n# ${t}: ${texts.length} sources searched`);
  for (const th of data.themes) {
    if (th.coverage[t] !== 'not-researched') continue;
    const re = new RegExp(WORDS[th.id], 'i'), hits = [];
    for (const [id, s] of texts) { const m = re.exec(s); if (m) hits.push(`${id}: …${s.slice(Math.max(0, m.index - 50), m.index + 90)}…`); }
    console.log(`${th.id} [${hits.length}] ${hits.slice(0, 3).join(' || ')}`);
  }
}
