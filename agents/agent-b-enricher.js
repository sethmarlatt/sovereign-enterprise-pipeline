'use strict';

const Anthropic = require('@anthropic-ai/sdk');
const { validateHeroItem, validateGridCard } = require('../lib/schema');

const ENRICHER_SYSTEM_PROMPT = `You are a senior intelligence editor for Sovereign Enterprise, a publication for elite business decision-makers. Your job is to select and enrich top articles into two formats:

1. HERO DIGEST (5 items): The 5 most strategically important stories. For each, write a 1-sentence sovereign insight — a non-obvious strategic implication for enterprise leaders.

2. LEAD GRID (6 cards): 6 high-value supporting stories with a concise 1-sentence summary and a single topic tag (max 3 words, ALL CAPS).

Respond with ONLY valid JSON in this exact structure:
{
  "heroItems": [
    { "rank": 1, "title": "...", "summary": "...", "url": "...", "pillarId": "...", "pillarName": "...", "insight": "...", "source": "..." }
  ],
  "gridCards": [
    { "title": "...", "summary": "...", "url": "...", "pillarId": "...", "pillarName": "...", "tag": "TOPIC TAG" }
  ]
}`;

const MOCK_HERO_ITEMS = [
  {
    rank: 1,
    title: 'Anthropic Releases Claude 4 with Extended Reasoning Capabilities',
    summary: 'Anthropic unveils Claude 4 featuring breakthrough chain-of-thought reasoning, 200K context window, and native tool orchestration.',
    url: 'https://example.com/claude-4-release',
    pillarId: 'ai-technology',
    pillarName: 'AI & Technology',
    insight: 'Enterprises that deploy Claude 4 agent networks in 2026 will unlock 10x productivity gains in knowledge work — the window for first-mover advantage is 12 months.',
    source: 'TechCrunch',
  },
  {
    rank: 2,
    title: 'Gulf States Accelerate De-Dollarization With New Petro-Yuan Agreements',
    summary: 'Saudi Arabia and UAE have signed bilateral agreements settling 30% of oil exports in yuan — the most significant blow to petrodollar supremacy in five decades.',
    url: 'https://example.com/gulf-de-dollarization',
    pillarId: 'geopolitics',
    pillarName: 'Geopolitics & Global Affairs',
    insight: 'Any enterprise holding unhedged USD revenue exposure to Gulf energy markets now faces a structural currency risk that didn\'t exist 24 months ago.',
    source: 'New York Times',
  },
  {
    rank: 3,
    title: 'Private Credit Surpasses $2 Trillion AUM Milestone',
    summary: 'Private credit has crossed the $2T AUM threshold, displacing syndicated loans for mid-market borrowers and creating new systemic concentration risks.',
    url: 'https://example.com/private-credit-2-trillion',
    pillarId: 'financial-markets',
    pillarName: 'Financial Markets & Investing',
    insight: 'The private credit boom is compressing borrowing costs for growth-stage companies — savvy CFOs are refinancing bank debt now before the next liquidity cycle tightens.',
    source: 'Wall Street Journal',
  },
  {
    rank: 4,
    title: 'The New Competitive Moat: Sovereign Data Strategies Redefining Enterprise Value',
    summary: 'Leading enterprises are building proprietary data estates as primary competitive moats — outcompeting on intelligence velocity rather than traditional scale advantages.',
    url: 'https://example.com/sovereign-data-strategy',
    pillarId: 'business-strategy',
    pillarName: 'Business Strategy & Leadership',
    insight: 'Data estate quality is becoming the primary valuation input for AI-era M&A — companies without structured proprietary data will face brutal multiple compression.',
    source: 'Fast Company',
  },
  {
    rank: 5,
    title: 'Defense Tech Startups Raise $8B in Q1 2026 — Surpassing SaaS for First Time',
    summary: 'Defense and dual-use technology startups raised $8.1B in Q1 2026, surpassing enterprise SaaS as geopolitical tensions drive sovereign-aligned capital deployment.',
    url: 'https://example.com/defense-tech-funding-q1',
    pillarId: 'innovation-entrepreneurship',
    pillarName: 'Innovation & Entrepreneurship',
    insight: 'The defense-tech capital surge signals a decade-long government procurement boom — non-dilutive SBIR/STTR funding is now a viable primary growth channel for B2B founders.',
    source: 'Entrepreneur',
  },
];

const MOCK_GRID_CARDS = [
  {
    title: 'EU AI Act Compliance Deadline Hits: What Enterprises Must Do Now',
    summary: 'CIOs face mandatory audits, explainability requirements, and new liability frameworks for AI-driven decisions as the deadline arrives.',
    url: 'https://example.com/eu-ai-act-compliance',
    pillarId: 'ai-technology',
    pillarName: 'AI & Technology',
    tag: 'AI REGULATION',
  },
  {
    title: 'Fed Signals Two More Cuts in 2026 as Inflation Prints Below Target',
    summary: 'Federal Reserve minutes reveal consensus for two additional 25bps cuts, citing sustained disinflation and a softening labor market.',
    url: 'https://example.com/fed-rate-cuts-2026',
    pillarId: 'financial-markets',
    pillarName: 'Financial Markets & Investing',
    tag: 'MACRO POLICY',
  },
  {
    title: 'NATO Expands Cyber Defense Mandate as State-Sponsored Attacks Surge 340%',
    summary: 'NATO members ratified an expanded cyber defense mandate with new Article 5 equivalence provisions for state-sponsored cyber incidents.',
    url: 'https://example.com/nato-cyber-defense',
    pillarId: 'geopolitics',
    pillarName: 'Geopolitics & Global Affairs',
    tag: 'CYBER SECURITY',
  },
  {
    title: 'McKinsey: 70% of CEOs Cite AI Integration as Top Strategic Priority for 2026',
    summary: 'AI integration has displaced supply chain resilience and talent acquisition as the singular top priority for CEOs globally.',
    url: 'https://example.com/mckinsey-ceo-ai-survey',
    pillarId: 'business-strategy',
    pillarName: 'Business Strategy & Leadership',
    tag: 'CEO AGENDA',
  },
  {
    title: 'The Solopreneur Economy: 47M Americans Run AI-Augmented One-Person Businesses',
    summary: 'Census Bureau study finds 47 million Americans operating AI-augmented solo enterprises generating $2.3T in aggregate revenue.',
    url: 'https://example.com/solopreneur-economy-ai',
    pillarId: 'innovation-entrepreneurship',
    pillarName: 'Innovation & Entrepreneurship',
    tag: 'FUTURE WORK',
  },
  {
    title: 'Gold Hits $3,400 as Dollar Weakens on Debt Ceiling Standoff',
    summary: 'Gold breaks through $3,400/oz as the dollar index retreats 1.8% amid renewed congressional gridlock, with sovereign wealth funds increasing allocations.',
    url: 'https://example.com/gold-3400',
    pillarId: 'financial-markets',
    pillarName: 'Financial Markets & Investing',
    tag: 'HARD ASSETS',
  },
];

/**
 * Agent B: Enricher
 * Selects the top 5 hero items and 6 lead grid cards from all scouted articles.
 * In live mode, uses Claude to generate sovereign insights and tags.
 */
async function runEnricher(scoutResult, { dryRun = false, apiKey } = {}) {
  console.log('  [Agent B] Enriching articles into digest...');

  if (dryRun) {
    console.log('  [Agent B] Using mock enrichment data (dry run)');
    const heroItems = MOCK_HERO_ITEMS.map((item) => validateHeroItem(item));
    const gridCards = MOCK_GRID_CARDS.map((card) => validateGridCard(card));
    return { heroItems, gridCards };
  }

  const client = new Anthropic({ apiKey });

  const allArticles = scoutResult.pillars.flatMap((p) => p.articles);
  const articleSummary = allArticles.map((a, i) =>
    `[${i + 1}] pillarId="${a.pillarId}" pillarName="${a.pillarName}" title="${a.title}" url="${a.url}" summary="${a.summary.slice(0, 300)}" source="${a.source}"`
  ).join('\n');

  try {
    const msg = await client.messages.create({
      model: 'claude-opus-4-7',
      max_tokens: 4096,
      system: ENRICHER_SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Select and enrich from these ${allArticles.length} articles:\n\n${articleSummary}`,
        },
      ],
    });

    const text = msg.content[0].text.trim();
    const parsed = JSON.parse(text);

    const heroItems = (parsed.heroItems || []).slice(0, 5).map((item, i) => {
      item.rank = i + 1;
      return validateHeroItem(item);
    });

    const gridCards = (parsed.gridCards || []).slice(0, 6).map((card) => validateGridCard(card));

    return { heroItems, gridCards };
  } catch (err) {
    console.error(`  [Agent B] Enrichment failed: ${err.message}`);
    return { heroItems: [], gridCards: [] };
  }
}

module.exports = { runEnricher };
