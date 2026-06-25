const form = document.querySelector('#feelingForm');
const input = document.querySelector('#feelingInput');
const count = document.querySelector('#charCount');
const section = document.querySelector('#devotionSection');
const aboutDialog = document.querySelector('#aboutDialog');
let selectedFocus = 'blend';

const teachingFocuses = {
  blend: {
    label: 'BALANCED BIBLICAL BLEND',
    reflection: 'Receive grace, renew your hope, and take the next faithful step with God.'
  },
  grace: {
    label: 'GRACE & FINISHED WORK',
    reflection: 'Your standing with God rests on Jesus’ finished work, not on how perfectly you handle this moment.'
  },
  hope: {
    label: 'HOPE & ENCOURAGEMENT',
    reflection: 'Hope does not deny what is difficult; it remembers that today’s trouble cannot exhaust God’s goodness.'
  },
  'gentle-grace': {
    label: 'GENTLE GRACE & LOVE',
    reflection: 'You are held by a love that is patient with your weakness and present in your ordinary life.'
  },
  'renewed-mind': {
    label: 'RENEWED MIND & ACTION',
    reflection: 'Let Scripture reshape the thought beneath this feeling, then choose one practical response that reflects Christ.'
  },
  'active-faith': {
    label: 'ACTIVE FAITH IN GOD’S WORD',
    reflection: 'Faith looks toward God’s character, prays honestly, walks in love, and acts on the truth already revealed in Scripture.'
  }
};

const fallbackDevotion = {
  title: 'GRACE FOR THIS MOMENT',
  scriptures: [{ reference: '2 Corinthians 12:9' }, { reference: 'Hebrews 4:16' }],
  devotion: 'The app could not reach the devotion service just now, but you can still pause with these references. Bring the feeling honestly to God, receive His grace before you try to perform, and choose one faithful next step in love.',
  prayer: 'Father, meet me with Your grace. Help me receive Your Word, trust Your care, and take the next faithful step. Amen.',
  focus: 'blend',
  source: 'reference'
};

async function showGenerationStatus() {
  const status = document.querySelector('#generationStatus');
  try {
    const response = await fetch('/api/status');
    const result = await response.json();
    const seedText = result.verseSeedCount ? ` · ${result.verseSeedCount} seed references` : '';
    status.textContent = result.aiEnabled
      ? `AI personalization ready · ${result.model}${seedText}`
      : `Built-in seed mode${seedText}`;
    status.classList.toggle('ready', result.aiEnabled);
  } catch {
    status.textContent = 'Reference-only mode · devotion server is not connected';
  }
}

function scriptureDisplayText(scripture) {
  if (scripture.verse) return scripture.verse;
  return `Read and reflect on ${scripture.reference}.`;
}

function renderDevotion(devotion) {
  document.querySelector('#themeLabel').textContent = devotion.title;
  const scriptures = devotion.scriptures?.length ? devotion.scriptures : fallbackDevotion.scriptures;
  const scriptureList = document.querySelector('#scriptureList');
  scriptureList.replaceChildren();

  scriptures.forEach((scripture, index) => {
    if (index > 0) {
      const plus = document.createElement('span');
      plus.className = 'scripture-plus';
      plus.textContent = '+';
      scriptureList.append(plus);
    }

    const verse = document.createElement('blockquote');
    verse.textContent = scriptureDisplayText(scripture);
    const reference = document.createElement('p');
    reference.className = 'reference';
    reference.textContent = scripture.translation
      ? `${scripture.reference} · ${scripture.translation}`
      : scripture.reference;
    scriptureList.append(verse, reference);
  });

  document.querySelector('#devotionCopy').textContent = devotion.devotion;
  document.querySelector('#prayerText').textContent = devotion.prayer;
  document.querySelector('#sourceLabel').textContent = devotion.source === 'ai'
    ? 'PERSONALIZED WITH AI'
    : devotion.source === 'library'
      ? 'MATCHED FROM SEED VERSES'
      : 'REFERENCE-ONLY FALLBACK';
  document.querySelector('#focusLabel').textContent = (teachingFocuses[devotion.focus] || teachingFocuses.blend).label;
  section.hidden = false;
  requestAnimationFrame(() => {
    section.classList.add('visible');
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

async function requestDevotion(feeling, focus) {
  try {
    const response = await fetch('/api/devotion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feeling, focus })
    });
    if (!response.ok) throw new Error('Devotion unavailable');
    return { ...await response.json(), focus };
  } catch {
    return { ...fallbackDevotion, focus };
  }
}

input.addEventListener('input', () => {
  count.textContent = `${input.value.length} / 320`;
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  const button = form.querySelector('button[type="submit"]');
  button.classList.add('loading');
  button.querySelector('span').textContent = 'Preparing...';
  const devotion = await requestDevotion(text, selectedFocus);
  renderDevotion(devotion);
  button.classList.remove('loading');
  button.querySelector('span').textContent = 'Receive a devotion';
});

document.querySelectorAll('[data-focus]').forEach((button) => {
  button.addEventListener('click', () => {
    selectedFocus = button.dataset.focus;
    document.querySelectorAll('[data-focus]').forEach((option) => {
      option.classList.toggle('active', option === button);
      option.setAttribute('aria-pressed', String(option === button));
    });
  });
  button.setAttribute('aria-pressed', String(button.classList.contains('active')));
});

document.querySelectorAll('[data-prompt]').forEach((button) => {
  button.addEventListener('click', () => {
    input.value = button.dataset.prompt;
    input.dispatchEvent(new Event('input'));
    input.focus();
  });
});

document.querySelector('#anotherButton').addEventListener('click', () => {
  section.classList.remove('visible');
  input.value = '';
  input.dispatchEvent(new Event('input'));
  input.focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.querySelector('#copyButton').addEventListener('click', async () => {
  const scriptureText = [...document.querySelectorAll('#scriptureList blockquote, #scriptureList .reference')]
    .map(element => element.textContent)
    .join('\n');
  const text = [
    scriptureText,
    document.querySelector('#devotionCopy').textContent,
    `Prayer: ${document.querySelector('#prayerText').textContent}`
  ].join('\n\n');
  await navigator.clipboard.writeText(text);
  const label = document.querySelector('#copyButton span');
  label.textContent = 'Copied';
  window.setTimeout(() => { label.textContent = 'Copy'; }, 1600);
});

document.querySelector('#aboutButton').addEventListener('click', () => aboutDialog.showModal());
document.querySelector('#dialogClose').addEventListener('click', () => aboutDialog.close());
aboutDialog.addEventListener('click', (event) => {
  if (event.target === aboutDialog) aboutDialog.close();
});

showGenerationStatus();
