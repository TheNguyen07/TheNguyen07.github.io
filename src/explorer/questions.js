import { countryMap, pretty, normalize, wd, wiki, clean, yearLabel } from './knowledge.js'
import { events, triples } from './subjects.js'
const deck = []
const add = (q) => deck.push(q)
const sovereign = new Set(['Sovereign country', 'Country'])
for (const [title, c] of countryMap) {
  const main = sovereign.has(c.type)
  const name = pretty(title)
  const base = {
    topic: title,
    country: title,
    category: 'Geography',
    level: c.rank <= 2 ? 1 : c.rank <= 4 ? 2 : 3,
    main,
  }
  const properties = [
    ['P36', 'capital', 'What is the capital of ' + name + '?'],
    ['P38', 'currency', 'Which currency is used in ' + name + '?'],
    ['P30', 'continent', 'Which continent or world region is ' + name + ' part of?'],
  ]
  for (const [key, pool, prompt] of properties) {
    const unique = [...new Set(c.claims[key])]
    if (
      unique.length !== 1 ||
      ([
        'Israel',
        'Benin',
        'Malaysia',
        'Netherlands',
        'Tanzania',
        'Equatorial Guinea',
        'Western Sahara',
        'Palestine (region)',
        'Nauru',
        'Antarctica',
        'Switzerland',
        'Northern Cyprus',
        'Somaliland',
      ].includes(title) &&
        key === 'P36')
    )
      continue
    if (
      key === 'P30' &&
      [
        'Heard Island and McDonald Islands',
        'Turkey',
        'Russia',
        'Cyprus',
        'Armenia',
        'Kazakhstan',
        'Azerbaijan',
        'Georgia (country)',
        'Egypt',
        'Indonesia',
      ].includes(title)
    )
      continue
    const answer = unique[0]
    if (
      !answer ||
      answer === 'Insular Oceania' ||
      normalize(answer) === normalize(name) ||
      answer.includes('disambiguation')
    )
      continue
    add({
      ...base,
      key: title + '/' + key,
      answer,
      pool,
      prompt,
      source: wd(c.id) + '#' + key,
      level:
        pool === 'currency'
          ? Math.min(3, base.level + 1)
          : pool === 'continent'
            ? Math.min(2, base.level)
            : base.level,
      explain:
        pool === 'capital'
          ? answer + ' is the capital of ' + name + '. The map places ' + name + ' in ' + c.area + '.'
          : pool === 'currency'
            ? name + ' uses the ' + answer + '. See the currency statement and its dates in Wikidata.'
            : name + ' is in ' + c.area + ', classified under ' + answer + ' in Wikidata.',
    })
  }
}
// Prompt templates use specific cues to avoid guessing which of many valid
// connections a question expects. Article targets point to the evidence.
const people = {
  Hokusai: 'Who made the woodblock print The Great Wave off Kanagawa?',
  'Murasaki Shikibu': 'Who wrote The Tale of Genji?',
  'Claude Monet': 'Who painted Impression, Sunrise?',
  'Victor Hugo': 'Who wrote Les Misérables?',
  'Albert Einstein': 'Which physicist developed the theory of relativity?',
  'Johannes Gutenberg': 'Who developed the mechanical printing press in 15th-century Europe?',
  'Leonardo da Vinci': 'Who painted the Mona Lisa?',
  'Dante Alighieri': 'Who wrote the Divine Comedy?',
  Homer: 'Which ancient Greek poet is traditionally credited with the Odyssey?',
  Confucius: 'Which Chinese teacher gave Confucianism its name?',
  'Charles Darwin': 'Who wrote On the Origin of Species and proposed evolution by natural selection?',
  'William Shakespeare': 'Who wrote Hamlet?',
  'Jane Austen': 'Who wrote Pride and Prejudice?',
  'Alexander Fleming': 'Who discovered penicillin in 1928?',
  'Tim Berners-Lee': 'Who invented the World Wide Web?',
  'Neil Armstrong': 'Who commanded Apollo 11?',
  'Harper Lee': 'Who wrote To Kill a Mockingbird?',
  'Miguel de Cervantes': 'Who wrote Don Quixote?',
  'Yuri Gagarin': 'Who orbited Earth aboard Vostok 1?',
  'Leo Tolstoy': 'Who wrote War and Peace?',
  'Nelson Mandela': 'Who became South Africa’s first Black president?',
  'Louis Pasteur': 'Which French scientist gave pasteurization its name?',
  'Thomas Edison': 'Who invented the phonograph in 1877?',
  'Vincent van Gogh': 'Who painted The Starry Night?',
  'Pablo Picasso': 'Who painted Guernica?',
  'Johann Sebastian Bach': 'Who composed the Brandenburg Concertos?',
}
const places = {
  'Mount Fuji': 'Which country is home to Mount Fuji?',
  'Eiffel Tower': 'In which country is the Eiffel Tower?',
  Colosseum: 'Which modern country contains the Colosseum in Rome?',
  'Great Pyramid of Giza': 'Which country contains the Great Pyramid of Giza?',
  Parthenon: 'Which country contains the original Parthenon?',
  'Taj Mahal': 'Which country is home to the Taj Mahal?',
  'Machu Picchu': 'Which country is home to Machu Picchu?',
  'Chichen Itza': 'Which country contains the Maya city of Chichén Itzá?',
  Alhambra: 'In which country is the Alhambra palace complex?',
  'Great Barrier Reef': 'Off the coast of which country is the Great Barrier Reef?',
  '2010 FIFA World Cup': 'Which country hosted the 2010 FIFA World Cup?',
}
for (const [a, label, b, cat, country] of triples) {
  const prompt = people[a] || (countryMap.has(a) && places[b])
  if (!prompt) continue
  add({
    key: 'article/' + a + '/' + b,
    topic: a,
    country,
    prompt,
    answer: a,
    level:
      places[b] ||
      [
        'William Shakespeare',
        'Albert Einstein',
        'Leonardo da Vinci',
        'Vincent van Gogh',
        'Neil Armstrong',
      ].includes(a)
        ? 1
        : 2,
    main: true,
    category: cat,
    pool: places[b] ? 'country' : 'people',
    source: wiki(
      [
        'Theory of relativity',
        'Printing press',
        'Confucianism',
        'Natural selection',
        'Penicillin',
        'World Wide Web',
        'Vostok 1',
        'South Africa',
        'Pasteurization',
        'Phonograph',
      ].includes(b)
        ? a
        : b,
    ),
    explain: a + ' ' + label + ' ' + b + '.',
  })
}
for (const [subject, answer, prompt, pool, options, cat, country] of [
  [
    'Meiji Restoration',
    'Emperor Meiji',
    'Under whom was imperial rule restored in Japan in 1868?',
    'people',
    ['Tokugawa Ieyasu', 'Emperor Hirohito', 'Emperor Taishō'],
    'History',
    'Japan',
  ],
  [
    'The Great Wave off Kanagawa',
    'Mount Fuji',
    'Which mountain appears in the background of Hokusai’s Great Wave?',
    'mountain',
    ['Mount Everest', 'Mount Kita', 'Mount Kilimanjaro'],
    'Culture',
    'Japan',
  ],
  [
    'Shinkansen',
    'Japan',
    'Which country opened the first Shinkansen line?',
    'country',
    null,
    'Inventions',
    'Japan',
  ],
  [
    'Kinkaku-ji',
    'Kyoto',
    'In which city would you find the Golden Pavilion, Kinkaku-ji?',
    'city',
    ['Osaka', 'Tokyo', 'Sapporo'],
    'Culture',
    'Japan',
  ],
  ['Shinto', 'Japan', 'In which country did Shinto originate?', 'country', null, 'Religion', 'Japan'],
  [
    'Marie Curie',
    'Radium',
    'Which element, besides polonium, did Marie and Pierre Curie discover?',
    'element',
    ['Uranium', 'Neon', 'Platinum'],
    'Science',
    'France',
  ],
  [
    'Roman Empire',
    'Roman Republic',
    'Which republic preceded the Roman Empire?',
    'civilization',
    ['Athenian Republic', 'Republic of Venice', 'Republic of Genoa'],
    'Civilizations',
    'Italy',
  ],
  [
    'Ancient Egypt',
    'Nile',
    'Along which river did ancient Egyptian civilization develop?',
    'river',
    ['Euphrates', 'Amazon', 'Indus'],
    'Civilizations',
    'Egypt',
  ],
  [
    'Tutankhamun',
    'Ancient Egypt',
    'Which civilization did the pharaoh Tutankhamun rule?',
    'civilization',
    ['Ancient Greece', 'Ancient Rome', 'Sumer'],
    'People',
    'Egypt',
  ],
  [
    'Buddhism',
    'The Buddha',
    'Whose teachings form the foundation of Buddhism?',
    'people',
    ['Confucius', 'Laozi', 'Mahavira'],
    'Religion',
    'India',
  ],
  [
    'Hinduism',
    'Vedas',
    'What is the Sanskrit collection of sacred texts foundational to Hinduism called?',
    'text',
    ['Quran', 'Torah', 'Tripitaka'],
    'Religion',
    'India',
  ],
  [
    'Mongol Empire',
    'Genghis Khan',
    'Who founded the Mongol Empire?',
    'people',
    ['Kublai Khan', 'Timur', 'Attila'],
    'Civilizations',
    'Mongolia',
  ],
  [
    'American Civil War',
    'Abraham Lincoln',
    'Who was U.S. president when the American Civil War began?',
    'people',
    ['Ulysses S. Grant', 'George Washington', 'Andrew Johnson'],
    'Wars',
    'United States',
  ],
  [
    'Apollo 11',
    'Moon',
    'On what celestial body did Apollo 11 land?',
    'space',
    ['Mars', 'Venus', 'Mercury'],
    'Science',
    'United States',
  ],
  [
    'Inca Empire',
    'Cusco',
    'What was the capital of the Inca Empire?',
    'city',
    ['Lima', 'Quito', 'Tenochtitlan'],
    'Civilizations',
    'Peru',
  ],
  [
    'Islam',
    'Quran',
    'What is the central religious text of Islam?',
    'text',
    ['Torah', 'Vedas', 'Bible'],
    'Religion',
  ],
  [
    'Fall of Constantinople',
    'Ottoman Empire',
    'Which empire conquered Constantinople in 1453?',
    'empire',
    ['Mongol Empire', 'British Empire', 'Byzantine Empire'],
    'Wars',
    'Turkey',
  ],
  [
    'Mesopotamia',
    'Tigris',
    'Which river, along with the Euphrates, gave Mesopotamia its name?',
    'river',
    ['Indus', 'Danube', 'Nile'],
    'Civilizations',
    'Iraq',
  ],
]) {
  add({
    key: 'fact/' + subject,
    topic: subject,
    answer,
    prompt,
    pool,
    options,
    category: cat,
    country,
    level: ['Apollo 11', 'Buddhism', 'Islam', 'Tutankhamun', 'American Civil War'].includes(subject)
      ? 1
      : 2,
    main: true,
    source: wiki(subject),
    explain: answer + ' is the answer to this question about ' + subject + '.',
  })
}
for (const [y, title, caption] of events) {
  if (
    ![
      1868, 1776, 1789, 1914, 1939, 1945, 1990, 1991, 1707, 1453, 1492, 1861, 1960, 1603, 1947, 710,
      794,
    ].includes(y)
  )
    continue
  add({
    key: 'year/' + title,
    topic: title,
    answer: String(y),
    category: 'History',
    country: /Japan|Nara|Heian|Meiji|Tokugawa/.test(title) ? 'Japan' : undefined,
    main: true,
    prompt: 'In what year did this happen? “' + caption + '”',
    pool: 'year',
    level: y < 1700 ? 3 : [1776, 1914, 1939].includes(y) ? 1 : 2,
    source: wiki(title),
    explain: yearLabel(y) + ' · ' + caption + '.',
  })
}
export const questions = deck
export const categories = [...new Set(deck.map((q) => q.category))].sort()
export const byId = new Map(deck.map((q) => [q.key, q]))
const aliases = {
  'United States': ['USA', 'US', 'United States of America'],
  'United Kingdom': ['UK'],
  'Washington, D.C.': ['Washington DC', 'Washington'],
  Quran: ['Koran'],
  'The Buddha': ['Buddha', 'Siddhartha Gautama'],
  Cusco: ['Cuzco'],
  'City of Brussels': ['Brussels'],
  'Emperor Meiji': ['Meiji'],
  'Mount Fuji': ['Mt Fuji'],
  Kyiv: ['Kiev'],
  Beijing: ['Peking'],
  Tokyo: ['Tōkyō'],
  'Japanese yen': ['yen'],
  'United States dollar': ['US dollar', 'USD'],
  'Pound sterling': ['British pound'],
}
const uniqueCurrencyWords = new Set(
  [...new Set(deck.filter((q) => q.pool === 'currency').map((q) => q.answer))].filter(
    (name, _, all) =>
      name.split(' ').length === 2 && all.filter((n) => n.endsWith(name.split(' ')[1])).length === 1,
  ),
)
export function correct(q, input) {
  const accepted = [q.answer, clean(q.answer), q.answer.split(',')[0], ...(aliases[q.answer] || [])]
  if (q.pool === 'currency' && uniqueCurrencyWords.has(q.answer))
    accepted.push(q.answer.split(' ')[1])
  if (q.pool === 'people' && !['The Buddha', 'Genghis Khan', 'Emperor Meiji'].includes(q.answer))
    accepted.push(q.answer.split(' ').at(-1))
  const norm = (v) => normalize(v.trim().replace(/^the /i, ''))
  return !!norm(input) && accepted.some((t) => norm(t) === norm(input))
}
export function shuffle(a) {
  const out = a.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
export function choices(q) {
  const options =
    q.options ||
    shuffle([
      ...new Set(
        deck.filter((x) => x.pool === q.pool && x.main && !correct(q, x.answer)).map((x) => x.answer),
      ),
    ])
  return shuffle([q.answer, ...options.slice(0, 3)])
}
export function difficulty(stats) {
  const recent = stats.attempts.slice(-10)
  if (recent.length < 4) return 1
  const percent = recent.filter((i) => i.ok).length / recent.length
  return percent >= 0.8 ? 3 : percent >= 0.55 ? 2 : 1
}
export function pick(pool, stats, seen) {
  let eligible = pool.filter((q) => !seen.includes(q.key))
  const due = new Set(stats.due.map((a) => a.key)),
    level = difficulty(stats)
  const reviews = eligible.filter((q) => due.has(q.key))
  if (reviews.length) return shuffle(reviews)[0]
  const fresh = eligible.filter((q) => !stats.facts.has(q.key))
  if (fresh.length) eligible = fresh
  const suitable = eligible.filter((q) => q.level <= level)
  if (suitable.length) eligible = suitable
  const category = shuffle([...new Set(eligible.map((q) => q.category))])[0]
  return shuffle(eligible.filter((q) => q.category === category))[0]
}
