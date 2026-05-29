'use strict';

const Anthropic = require('@anthropic-ai/sdk');
const { fetchPillarArticles } = require('../lib/fetcher');
const { validateArticle } = require('../lib/schema');

const RANK_SYSTEM_PROMPT = `You are a sovereign intelligence analyst. Given a list of news articles for a specific content pillar, rank the top 3 by strategic relevance to senior enterprise decision-makers. Return ONLY valid JSON — an array of objects with fields: id, title, url, summary, pillarId, pillarName, source. No markdown, no commentary.`;

/**
 * Agent A: Scout
 * Fetches articles from RSS feeds for each pillar.
 * In live mode, uses Claude to rank and select the top articles per pillar.
 */
async function runScout(pillars, { dryRun = false, apiKey } = {}) {
  console.log('  [Agent A] Starting scout across pillars...');
  const pillarResults = [];
  let totalArticles = 0;

  const client = !dryRun && apiKey ? new Anthropic({ apiKey }) : null;

  for (const pillar of pillars) {
    process.stdout.write(`  [Agent A] Scouting: ${pillar.emoji} ${pillar.name}... `);

    const rawArticles = await fetchPillarArticles(pillar, { dryRun });

    let selectedArticles = rawArticles;

    if (!dryRun && client && rawArticles.length > 0) {
      try {
        const articleList = rawArticles.map((a, i) => `${i + 1}. [${a.id}] ${a.title} — ${a.summary.slice(0, 200)}`).join('\n');

        const msg = await client.messages.create({
          model: 'claude-opus-4-7',
          max_tokens: 1024,
          system: RANK_SYSTEM_PROMPT,
          messages: [
            {
              role: 'user',
              content: `Pillar: ${pillar.name}\n\nArticles:\n${articleList}\n\nReturn the top 3 as JSON array using the original article IDs.`,
            },
          ],
        });

        const text = msg.content[0].text.trim();
        const parsed = JSON.parse(text);
        selectedArticles = parsed.slice(0, 3).map((a) => ({
          ...rawArticles.find((r) => r.id === a.id) || a,
          pillarId: pillar.id,
          pillarName: pillar.name,
        }));
      } catch (err) {
        console.error(`\n  [Agent A] Ranking failed for ${pillar.name}, using raw: ${err.message}`);
        selectedArticles = rawArticles.slice(0, 3);
      }
    } else {
      selectedArticles = rawArticles.slice(0, 3);
    }

    const validated = selectedArticles.map((a) => {
      try { return validateArticle(a); }
      catch (e) { console.error(`  [Agent A] Schema error: ${e.message}`); return null; }
    }).filter(Boolean);

    totalArticles += validated.length;
    pillarResults.push({ pillar, articles: validated });
    console.log(`${validated.length} articles`);
  }

  return {
    pillars: pillarResults.map(({ pillar, articles }) => ({
      id: pillar.id,
      name: pillar.name,
      emoji: pillar.emoji,
      articleCount: articles.length,
      articles,
    })),
    totalArticles,
  };
}

module.exports = { runScout };
