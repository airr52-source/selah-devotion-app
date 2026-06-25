# Selah

A focused, grace-based devotional generator: one honest feeling in, one short Scripture-rooted devotion out.

## Run it

Use Node.js 18 or newer:

```bash
npm start
```

Then open `http://127.0.0.1:4173`.

For AI-personalized devotions, set an OpenAI API key before starting:

```bash
OPENAI_API_KEY=your_key npm start
```

You can optionally set `OPENAI_MODEL`; the default is `gpt-5.5`. The API key stays on the server and is never exposed to the browser. Without a key or when the API is unavailable, Selah uses the seed Bible reference database.

## Verse seed database

The main structured verse database is:

```text
src/data/ai_devotion_bible_verse_seed_dataset.json
```

It currently contains 186 reference entries across these topics:

- Inspirational
- Healing
- Strength
- Love
- Worry and Anxiety
- Forgiveness
- Grief and Loss
- Comfort
- Friendship
- God's Promises
- Encouragement
- Freedom

The Markdown version is kept beside it for human review:

```text
src/data/ai_devotion_bible_verse_seed_dataset.md
```

To expand the app, add more objects to the JSON file using the same schema: `topic`, `reference`, `tags`, `translation_text_included`, and `recommended_translation_source`.

## Biblical guardrails

- Scripture references are selected from the reviewed seed JSON database.
- The seed database stores references and topics only, not copyrighted Bible translation text.
- When verse text is needed, the server attempts to fetch the public-domain World English Bible text through `bible-api.com`; if that lookup is unavailable, the app falls back to showing the reference only.
- AI may select one or two passages from matched seed references; it cannot invent or alter a verse.
- The prompt explicitly rejects prosperity teaching, shame, spiritual diagnosis, and claims of a guaranteed outcome.
- This is a one-way devotional experience, not a chatbot.

## Teaching emphases

Users may choose a balanced blend or one broad emphasis inspired by themes associated with Joseph Prince, Joel Osteen, Max Lucado, Joyce Meyer, and Kenneth Copeland. The app does not imitate their voices or claim their endorsement. Scripture remains authoritative, and guarantees of wealth, healing, or specific outcomes are excluded.
