import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
const seedPath = new URL('./src/data/ai_devotion_bible_verse_seed_dataset.json', import.meta.url);
const verseSeed = JSON.parse(await readFile(seedPath, 'utf8'));

const verseTextCache = new Map();
const MAX_CANDIDATES_FOR_AI = 28;

const topicAliases = {
  Inspirational: ['inspire', 'inspired', 'hope', 'future', 'discouraged', 'encouraged', 'motivation', 'meaning'],
  Healing: ['heal', 'healing', 'sick', 'sickness', 'health', 'pain', 'wound', 'medical', 'body', 'broken'],
  Strength: ['strength', 'weak', 'weary', 'tired', 'exhausted', 'cannot cope', "can't cope", 'courage', 'brave'],
  Love: ['love', 'loved', 'beloved', 'rejected', 'accepted', 'lonely', 'god love', 'soak in god love'],
  'Worry and Anxiety': ['worry', 'worried', 'anxious', 'anxiety', 'afraid', 'fear', 'fearful', 'panic', 'stress', 'sales', 'money', 'uncertain'],
  Forgiveness: ['forgive', 'forgiveness', 'guilt', 'shame', 'sin', 'condemnation', 'offended', 'nasty', 'comment', 'reply', 'bitter'],
  'Grief and Loss': ['grief', 'loss', 'lost', 'sad', 'sorrow', 'mourning', 'died', 'death', 'cry', 'brokenhearted'],
  Comfort: ['comfort', 'peace', 'rest', 'quiet', 'afternoon', 'soak', 'help', 'trouble', 'alone', 'burden'],
  Friendship: ['friend', 'friendship', 'relationship', 'betrayed', 'community', 'people', 'children', 'family', 'communicate'],
  "God's Promises": ['promise', 'promises', 'provision', 'provide', 'need', 'future', 'prayer', 'answering prayer', 'waiting', 'delay'],
  Encouragement: ['encourage', 'encouragement', 'down', 'disappointed', 'press on', 'give up', 'need encouragement'],
  Freedom: ['freedom', 'free', 'bondage', 'stuck', 'addiction', 'temptation', 'past', 'new start', 'renewed']
};

const referenceAliases = {
  'Philippians 4:6-7': ['anxious', 'anxiety', 'worry', 'prayer', 'peace'],
  '1 Peter 5:7': ['anxious', 'anxiety', 'care', 'burden'],
  'Philippians 4:19': ['provision', 'provide', 'needs', 'money', 'financial', 'family provision'],
  'James 1:5': ['wisdom', 'decision', 'guidance', 'children', 'communicate'],
  'Proverbs 3:5-6': ['wisdom', 'guidance', 'direction', 'decision', 'trust', 'children', 'communicate'],
  'Psalm 32:8': ['wisdom', 'guidance', 'direction', 'decision', 'children', 'communicate'],
  'Matthew 11:28-30': ['rest', 'weary', 'tired', 'burden', 'quiet'],
  'Psalm 34:18': ['grief', 'sad', 'brokenhearted', 'loss'],
  'Ephesians 4:32': ['forgive', 'forgiveness', 'offended', 'nasty comment'],
  'Romans 12:9-10': ['relationship', 'love', 'friendship'],
  '2 Timothy 1:7': ['fear', 'afraid', 'courage', 'timid']
};

const focusLanguage = {
  blend: 'Receive grace, remember God’s presence, and take the next faithful step.',
  grace: 'Rest in Jesus’ finished work before you try to fix the feeling.',
  hope: 'Let hope speak without pretending the hard thing is easy.',
  'gentle-grace': 'Receive God’s gentle nearness in this ordinary, honest moment.',
  'renewed-mind': 'Let Scripture renew the thought beneath the emotion, then choose one wise response.',
  'active-faith': 'Turn God’s Word into prayer, love, and one obedient action today.'
};

const teachingFocuses = {
  blend: 'Blend these themes: Christ-centered grace, grounded hope, gentle reassurance of God’s love, renewal of the mind, and active faith expressed through prayer and love.',
  grace: 'Emphasize the new-covenant grace of Jesus, His finished work, righteousness received as a gift, freedom from condemnation, and holiness flowing from being loved.',
  hope: 'Emphasize hope, encouragement, gratitude, dignity, and expectation of God’s faithful presence. Never equate faith with material success or promise a favorable outcome.',
  'gentle-grace': 'Use a gentle pastoral emphasis on God’s grace, forgiveness, nearness, and love in ordinary life. Keep the language warm but do not imitate any author’s distinctive style.',
  'renewed-mind': 'Emphasize renewing the mind with Scripture, practical application, emotional honesty, personal responsibility, and one wise next step empowered by grace.',
  'active-faith': 'Emphasize confidence in God’s Word, prayer, walking in love, identity in Christ, and faith expressed through action. Never guarantee healing, wealth, victory, or a specific result; never blame suffering on insufficient faith.'
};

const devotionalGuidance = {
  Inspirational: {
    title: 'HOPE FOR TODAY',
    line: 'God’s Word lifts your eyes without asking you to deny what is in front of you.'
  },
  Healing: {
    title: 'GRACE IN WEAKNESS',
    line: 'Bring your need for healing to God with honesty, and receive care without shame.'
  },
  Strength: {
    title: 'STRENGTH FOR THE NEXT STEP',
    line: 'God does not despise your weakness; He meets you there with sustaining grace.'
  },
  Love: {
    title: 'HELD IN GOD’S LOVE',
    line: 'Before you perform, improve, or explain yourself, God’s love in Christ is already moving toward you.'
  },
  'Worry and Anxiety': {
    title: 'PEACE FOR ANXIOUS THOUGHTS',
    line: 'Anxiety may be loud, but it is not lord; you can bring the whole burden into God’s care.'
  },
  Forgiveness: {
    title: 'FREE TO FORGIVE',
    line: 'Grace does not excuse wrong, but it releases your heart from being ruled by bitterness.'
  },
  'Grief and Loss': {
    title: 'GOD NEAR THE ACHE',
    line: 'Scripture gives room for tears, and God draws near without rushing your grief.'
  },
  Comfort: {
    title: 'COMFORT IN HIS PRESENCE',
    line: 'You do not have to make this moment impressive; you can simply receive God’s nearness.'
  },
  Friendship: {
    title: 'GRACE FOR RELATIONSHIPS',
    line: 'God’s wisdom helps you love people truthfully, patiently, and with healthy boundaries.'
  },
  "God's Promises": {
    title: 'ANCHOR IN GOD’S PROMISES',
    line: 'God’s promises are not a way to control outcomes; they are an anchor for trust while you walk faithfully.'
  },
  Encouragement: {
    title: 'COURAGE TO CONTINUE',
    line: 'Encouragement is not denial; it is grace strengthening your heart to keep walking with God.'
  },
  Freedom: {
    title: 'WALKING IN FREEDOM',
    line: 'In Christ, your past and your struggle do not get the final word over your identity.'
  }
};

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hashText(value) {
  return [...normalizeText(value)].reduce((total, character) => ((total * 31) + character.charCodeAt(0)) >>> 0, 0);
}

function wordsFrom(value) {
  return new Set(normalizeText(value).split(' ').filter(word => word.length > 2));
}

function scoreSeedEntry(entry, normalizedFeeling, feelingWords) {
  const aliases = topicAliases[entry.topic] || [];
  const preciseAliases = referenceAliases[entry.reference] || [];
  const fields = [entry.topic, ...(entry.tags || []), ...aliases, ...preciseAliases].map(normalizeText);
  let score = 0;

  for (const field of fields) {
    if (!field) continue;
    if (normalizedFeeling.includes(field)) score += 8 + field.length;
    for (const word of field.split(' ')) {
      if (word.length > 2 && feelingWords.has(word)) score += 3;
    }
  }
  for (const alias of preciseAliases.map(normalizeText)) {
    if (alias && normalizedFeeling.includes(alias)) score += 20;
  }

  return score;
}

function matchVerseReferences(feeling, limit = 8) {
  const normalizedFeeling = normalizeText(feeling);
  const feelingWords = wordsFrom(normalizedFeeling);
  const scored = verseSeed
    .map((entry, index) => ({
      ...entry,
      index,
      score: scoreSeedEntry(entry, normalizedFeeling, feelingWords)
    }))
    .filter(entry => entry.reference && entry.topic);

  const highest = Math.max(0, ...scored.map(entry => entry.score));
  const pool = scored
    .filter(entry => highest === 0 ? entry.topic === 'Encouragement' || entry.topic === 'Inspirational' : entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);

  const start = highest === 0 ? hashText(feeling) % Math.max(1, pool.length) : 0;
  const rotated = [...pool.slice(start), ...pool.slice(0, start)];
  const byReference = new Map();
  for (const entry of rotated) {
    if (!byReference.has(entry.reference)) byReference.set(entry.reference, entry);
  }

  return [...byReference.values()].slice(0, limit);
}

function selectLocalReferences(feeling) {
  return matchVerseReferences(feeling, 10).slice(0, 2);
}

async function fetchPublicDomainVerse(reference) {
  const cacheKey = normalizeText(reference);
  if (verseTextCache.has(cacheKey)) return verseTextCache.get(cacheKey);

  const url = `https://bible-api.com/${encodeURIComponent(reference)}?translation=web`;
  try {
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Verse lookup failed: ${response.status}`);
    const data = await response.json();
    const text = data.text?.replace(/\s+/g, ' ').trim();
    const verse = text ? {
      reference: data.reference || reference,
      verse: `“${text}”`,
      translation: 'WEB',
      source: 'bible-api.com'
    } : { reference };
    verseTextCache.set(cacheKey, verse);
    return verse;
  } catch {
    const fallback = { reference };
    verseTextCache.set(cacheKey, fallback);
    return fallback;
  }
}

async function resolveScriptures(entries) {
  return Promise.all(entries.map(entry => fetchPublicDomainVerse(entry.reference)));
}

function dominantTopic(entries) {
  return entries[0]?.topic || 'Encouragement';
}

function localGuidance(feeling, topic) {
  const normalized = normalizeText(feeling);
  if (/\b(wisdom|communicate|children|child|parent|dunno|decision|guidance)\b/.test(normalized)) {
    return {
      title: 'WISDOM FOR THIS CONVERSATION',
      line: 'God’s wisdom is not only about having the right answer; it also forms a humble, patient, listening heart.'
    };
  }
  if (/\b(provision|provide|money|financial|sales|sale|income|needs?)\b/.test(normalized)) {
    return {
      title: 'TRUSTING GOD FOR PROVISION',
      line: 'Provision concerns are real, and Scripture invites you to bring practical needs to God without fear or shame.'
    };
  }
  return devotionalGuidance[topic] || devotionalGuidance.Encouragement;
}

function createLocalDevotion(feeling, focus = 'blend') {
  const matches = selectLocalReferences(feeling);
  const topic = dominantTopic(matches);
  const guidance = localGuidance(feeling, topic);
  const focusLine = focusLanguage[focus] || focusLanguage.blend;
  const urgent = /\b(self harm|hurt myself|suicide|unsafe|danger|abuse|emergency)\b/i.test(feeling);
  const urgentLine = urgent
    ? ' If you may be in immediate danger or might hurt yourself, contact local emergency services now and tell a trusted person who can stay with you.'
    : '';
  const devotion = `${guidance.line} These references were chosen from your seed Bible database because they connect with ${topic.toLowerCase()} and the need expressed in your words. ${focusLine} Read the passages slowly, name the specific burden before the Lord, and choose one practical act of trust: pray honestly, ask for wise support, repair a relationship, rest, or do the next responsible thing in love.${urgentLine}`;
  const prayer = `Father, meet me with Your truth and grace. Help me receive Your Word, trust Your care, and take the next faithful step with You. Amen.`;

  return {
    title: guidance.title,
    devotion,
    prayer,
    focus,
    source: 'library',
    matchedTopic: topic,
    seedReferences: matches.map(({ reference, topic, tags }) => ({ reference, topic, tags }))
  };
}

async function createSeedDevotion(feeling, focus = 'blend') {
  const devotion = createLocalDevotion(feeling, focus);
  return {
    ...devotion,
    scriptures: await resolveScriptures(devotion.seedReferences)
  };
}

async function createAiDevotion(feeling, focus = 'blend') {
  if (!process.env.OPENAI_API_KEY) return createSeedDevotion(feeling, focus);

  const candidates = matchVerseReferences(feeling, MAX_CANDIDATES_FOR_AI)
    .map(({ reference, topic, tags }) => ({ reference, topic, tags }));
  const allowedReferences = candidates.map(({ reference }) => reference);
  const schema = {
    type: 'object',
    additionalProperties: false,
    properties: {
      references: {
        type: 'array',
        items: { type: 'string', enum: allowedReferences },
        minItems: 1,
        maxItems: 2
      },
      title: { type: 'string' },
      devotion: { type: 'string' },
      prayer: { type: 'string' }
    },
    required: ['references', 'title', 'devotion', 'prayer']
  };

  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-5.5',
      reasoning: { effort: 'low' },
      instructions: [
        'You write one-way Christian devotions, not chat responses.',
        'Use only the supplied seed Bible references. Do not quote Bible text yourself; the app fetches public-domain verse text separately.',
        'Be biblical, Christ-centered, grace-based, compassionate, and concise. Never imply that blessing is earned, that suffering proves weak faith, or that business success proves divine favor.',
        'Discern the underlying pastoral need, tensions, relationships, and practical decision in the user’s words. Do not merely classify the surface emotion.',
        'Choose one or two distinct references whose meaning directly addresses that underlying need. Prefer a fresh, precise fit over commonly repeated verses.',
        'The devotion must be 110-160 words. Mention how the selected references speak to the specific situation, distinguish grace from self-effort, and offer one concrete faithful next step.',
        'For danger, abuse, self-harm, or medical crisis language, encourage immediate help from local emergency services and a trusted person while still offering grace.',
        'The prayer must be 20-40 words, addressed to God, and end with Amen. The title must be 3-7 words in uppercase.',
        `Teaching emphasis: ${teachingFocuses[focus] || teachingFocuses.blend}`,
        `Seed reference candidates: ${JSON.stringify(candidates)}`
      ].join('\n'),
      input: feeling,
      max_output_tokens: 900,
      text: {
        format: {
          type: 'json_schema',
          name: 'personal_devotion',
          strict: true,
          schema
        }
      }
    })
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`OpenAI request failed (${response.status}): ${details.slice(0, 300)}`);
  }

  const result = await response.json();
  const outputText = result.output_text || result.output?.flatMap(item => item.content || []).find(item => item.type === 'output_text')?.text;
  if (!outputText) throw new Error('The AI response did not contain text');

  const generated = JSON.parse(outputText);
  const references = [...new Set(generated.references)];
  const seedReferences = references.map(reference => candidates.find(candidate => candidate.reference === reference));
  if (seedReferences.some(reference => !reference)) throw new Error('The AI selected an unknown reference');

  return {
    ...generated,
    focus,
    source: 'ai',
    matchedTopic: dominantTopic(seedReferences),
    seedReferences,
    scriptures: await resolveScriptures(seedReferences)
  };
}

async function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://127.0.0.1:${port}`);

    if (request.method === 'GET' && url.pathname === '/api/status') {
      return sendJson(response, 200, {
        aiEnabled: Boolean(process.env.OPENAI_API_KEY),
        model: process.env.OPENAI_MODEL || 'gpt-5.5',
        verseSeedCount: verseSeed.length,
        verseTextSource: 'World English Bible via bible-api.com, with reference-only fallback'
      });
    }

    if (request.method === 'GET' && url.pathname === '/api/verse-seed') {
      return sendJson(response, 200, {
        count: verseSeed.length,
        topics: [...new Set(verseSeed.map(entry => entry.topic))],
        entries: verseSeed
      });
    }

    if (request.method === 'GET' && url.pathname === '/api/verses') {
      const references = (url.searchParams.get('references') || '')
        .split('|')
        .map(reference => reference.trim())
        .filter(Boolean)
        .slice(0, 4)
        .map(reference => ({ reference }));
      return sendJson(response, 200, { scriptures: await resolveScriptures(references) });
    }

    if (request.method === 'POST' && url.pathname === '/api/devotion') {
      let body = '';
      for await (const chunk of request) {
        body += chunk;
        if (body.length > 5000) throw new Error('Request is too large');
      }
      const { feeling, focus = 'blend' } = JSON.parse(body);
      if (typeof feeling !== 'string' || feeling.trim().length < 3 || feeling.length > 320) {
        return sendJson(response, 400, { error: 'Please share between 3 and 320 characters.' });
      }
      if (!Object.hasOwn(teachingFocuses, focus)) {
        return sendJson(response, 400, { error: 'Unknown teaching emphasis.' });
      }
      const devotion = await createAiDevotion(feeling.trim(), focus);
      return sendJson(response, 200, devotion);
    }

    const requestedPath = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\//, '');
    const safePath = normalize(requestedPath).replace(/^(\.\.(\/|\\|$))+/, '');
    const filePath = join(root, safePath);
    if (!filePath.startsWith(root)) throw new Error('Invalid path');
    const file = await readFile(filePath);
    response.writeHead(200, { 'Content-Type': types[extname(filePath)] || 'application/octet-stream' });
    response.end(file);
  } catch (error) {
    const status = error.code === 'ENOENT' ? 404 : 500;
    response.writeHead(status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ error: status === 404 ? 'Not found' : 'A devotion could not be prepared right now.' }));
    if (status === 500) console.error(error.message);
  }
}).listen(port, host, () => {
  const displayHost = host === '0.0.0.0' ? '127.0.0.1' : host;
  console.log(`Selah is ready at http://${displayHost}:${port}`);
});
