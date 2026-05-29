'use strict';

const Parser = require('rss-parser');
const parser = new Parser({ timeout: 10000 });

const MOCK_ARTICLES = {
  'ai-technology': [
    {
      title: 'Anthropic Releases Claude 4 with Extended Reasoning Capabilities',
      url: 'https://example.com/claude-4-release',
      summary: 'Anthropic unveils Claude 4 featuring breakthrough chain-of-thought reasoning, 200K context window, and native tool orchestration — setting a new frontier for enterprise AI agents.',
      source: 'TechCrunch',
      publishedAt: new Date().toISOString(),
    },
    {
      title: 'OpenAI Partners with Fortune 500s for Custom GPT-5 Deployments',
      url: 'https://example.com/openai-enterprise-gpt5',
      summary: 'OpenAI announces dedicated enterprise agreements with over 40 Fortune 500 companies, offering fine-tuned GPT-5 models with proprietary data isolation and SLA guarantees.',
      source: 'Wired',
      publishedAt: new Date().toISOString(),
    },
    {
      title: 'EU AI Act Compliance Deadline Hits: What Enterprises Must Do Now',
      url: 'https://example.com/eu-ai-act-compliance',
      summary: 'As the EU AI Act\'s high-risk system compliance deadline arrives, CIOs face mandatory audits, explainability requirements, and new liability frameworks for AI-driven decisions.',
      source: 'Ars Technica',
      publishedAt: new Date().toISOString(),
    },
  ],
  'business-strategy': [
    {
      title: 'McKinsey: 70% of CEOs Cite AI Integration as Top Strategic Priority for 2026',
      url: 'https://example.com/mckinsey-ceo-ai-survey',
      summary: 'A McKinsey global CEO survey finds AI integration has displaced supply chain resilience and talent acquisition as the singular top strategic priority heading into 2026.',
      source: 'Harvard Business Review',
      publishedAt: new Date().toISOString(),
    },
    {
      title: 'The New Competitive Moat: How Sovereign Data Strategies Are Redefining Enterprise Value',
      url: 'https://example.com/sovereign-data-strategy',
      summary: 'Leading enterprises are building proprietary data estates as primary competitive moats — outcompeting on intelligence velocity rather than traditional scale advantages.',
      source: 'Fast Company',
      publishedAt: new Date().toISOString(),
    },
    {
      title: 'Return-to-Office Mandates Backfire: Talent Flight at Top Firms Accelerates',
      url: 'https://example.com/rto-talent-flight',
      summary: 'New data shows firms enforcing strict RTO policies lose senior talent at 2.3x the rate of flexible-work peers, triggering a quiet reversal among some of the most vocal mandate advocates.',
      source: 'Fortune',
      publishedAt: new Date().toISOString(),
    },
  ],
  'financial-markets': [
    {
      title: 'Fed Signals Two More Cuts in 2026 as Inflation Prints Below Target',
      url: 'https://example.com/fed-rate-cuts-2026',
      summary: 'Federal Reserve minutes reveal consensus for two additional 25bps cuts in 2026, citing sustained disinflation and a softening labor market as primary triggers.',
      source: 'MarketWatch',
      publishedAt: new Date().toISOString(),
    },
    {
      title: 'Private Credit Surpasses $2 Trillion AUM Milestone — Reshaping Capital Markets',
      url: 'https://example.com/private-credit-2-trillion',
      summary: 'Private credit has crossed the $2T AUM threshold, displacing syndicated loans for mid-market borrowers and creating new systemic concentration risks regulators are scrambling to assess.',
      source: 'Wall Street Journal',
      publishedAt: new Date().toISOString(),
    },
    {
      title: 'Gold Hits $3,400 as Dollar Weakens on Debt Ceiling Standoff',
      url: 'https://example.com/gold-3400-dollar-weakness',
      summary: 'Gold breaks through $3,400/oz as the dollar index retreats 1.8% amid renewed congressional gridlock over the debt ceiling, with sovereign wealth funds increasing allocations.',
      source: 'Financial Times',
      publishedAt: new Date().toISOString(),
    },
  ],
  'geopolitics': [
    {
      title: 'US–China Semiconductor Détente Signals Shift in Tech Cold War Dynamics',
      url: 'https://example.com/us-china-semiconductor-detente',
      summary: 'A quiet diplomatic channel between Washington and Beijing has produced preliminary agreement on semiconductor export control reciprocity, potentially unfreezing $40B in stalled chip deals.',
      source: 'Foreign Policy',
      publishedAt: new Date().toISOString(),
    },
    {
      title: 'NATO Expands Cyber Defense Mandate as State-Sponsored Attacks Surge 340%',
      url: 'https://example.com/nato-cyber-defense-expansion',
      summary: 'NATO members have ratified an expanded cyber defense mandate following a 340% surge in state-sponsored infrastructure attacks, with new Article 5 equivalence provisions for cyber incidents.',
      source: 'The Economist',
      publishedAt: new Date().toISOString(),
    },
    {
      title: 'Gulf States Accelerate De-Dollarization Push With New Petro-Yuan Agreements',
      url: 'https://example.com/gulf-de-dollarization',
      summary: 'Saudi Arabia and UAE have signed bilateral agreements settling 30% of oil exports in yuan, the most significant blow to petrodollar supremacy in five decades.',
      source: 'New York Times',
      publishedAt: new Date().toISOString(),
    },
  ],
  'innovation-entrepreneurship': [
    {
      title: 'Y Combinator W26 Batch: 60% of Companies Are AI-Native from Day One',
      url: 'https://example.com/yc-w26-ai-native',
      summary: 'Y Combinator\'s Winter 2026 cohort sets a record with 60% AI-native companies, signaling a structural shift where AI is no longer a feature but the core product architecture.',
      source: 'VentureBeat',
      publishedAt: new Date().toISOString(),
    },
    {
      title: 'Defense Tech Startups Raise $8B in Q1 2026 — Surpassing SaaS for First Time',
      url: 'https://example.com/defense-tech-funding-q1',
      summary: 'Defense and dual-use technology startups raised $8.1B in Q1 2026, surpassing enterprise SaaS for the first time as geopolitical tensions drive sovereign-aligned capital deployment.',
      source: 'Entrepreneur',
      publishedAt: new Date().toISOString(),
    },
    {
      title: 'The Solopreneur Economy: 47M Americans Now Run AI-Augmented One-Person Businesses',
      url: 'https://example.com/solopreneur-economy-ai',
      summary: 'A landmark Census Bureau study finds 47 million Americans operating AI-augmented solo enterprises, generating $2.3T in aggregate revenue and challenging traditional employment models.',
      source: 'Inc.',
      publishedAt: new Date().toISOString(),
    },
  ],
};

/**
 * Fetches articles for a pillar. In dry-run mode returns mock data.
 * In live mode fetches real RSS feeds.
 */
async function fetchPillarArticles(pillar, { dryRun = false } = {}) {
  if (dryRun) {
    const mocks = MOCK_ARTICLES[pillar.id] || [];
    return mocks.map((a, i) => ({
      id: `${pillar.id}-${i}`,
      title: a.title,
      url: a.url,
      summary: a.summary,
      pillarId: pillar.id,
      pillarName: pillar.name,
      source: a.source,
      publishedAt: a.publishedAt,
    }));
  }

  const articles = [];
  for (const feedUrl of pillar.feeds) {
    try {
      const feed = await parser.parseURL(feedUrl);
      for (const item of (feed.items || []).slice(0, 5)) {
        articles.push({
          id: `${pillar.id}-${Buffer.from(item.link || item.title || '').toString('hex').slice(0, 12)}`,
          title: item.title || '',
          url: item.link || '',
          summary: item.contentSnippet || item.summary || item.content || '',
          pillarId: pillar.id,
          pillarName: pillar.name,
          source: feed.title || feedUrl,
          publishedAt: item.isoDate || new Date().toISOString(),
        });
      }
    } catch (err) {
      console.error(`  [fetcher] Feed failed (${feedUrl}): ${err.message}`);
    }
  }
  return articles;
}

module.exports = { fetchPillarArticles };
