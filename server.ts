import express from 'express';
import path from 'path';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { Competitor, BuyingSignal, IntelligenceLog, BattleCard, RealtimeFeedEvent } from './src/types';

// Load local development settings without replacing variables provided by Vercel or the host.
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

// Declare initial internal state
let competitors: Competitor[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    website: 'openai.com',
    industry: 'Artificial Intelligence',
    employeesCount: 1650,
    pricingPlans: [
      { name: 'Plus', price: '$20', period: 'monthly' },
      { name: 'Pro', price: '$200', period: 'monthly' },
      { name: 'Enterprise', price: 'Contact Sales', period: 'custom' }
    ],
    features: ['GPT-4o API', 'Embeddings', 'Custom GPTs', 'Assistants API', 'DALL-E 3', 'Realtime Audio API'],
    hiringStatus: 'High Volume',
    hiringStats: { engineering: 45, sales: 22, marketing: 12, others: 15 },
    recentHiringAlert: 'Surge in Research & Development hires within Reasoning/O1 architectures',
    techStack: ['Python', 'Kubernetes', 'PyTorch', 'Rust', 'Next.js', 'Redis'],
    marketCapOrFunding: '$150B Valuation',
    sentimentScore: 84,
    sentimentTimeline: [
      { month: 'Jan', score: 80 },
      { month: 'Feb', score: 82 },
      { month: 'Mar', score: 85 },
      { month: 'Apr', score: 81 },
      { month: 'May', score: 84 }
    ],
    launches: [
      { title: 'GPT-4o mini launch', date: '2025-07-18', impact: 'high' },
      { title: 'Realtime Voice WebAPI rollout', date: '2025-10-02', impact: 'medium' },
      { title: 'SearchGPT Live deployment', date: '2026-02-14', impact: 'high' }
    ],
    tags: ['Market Leader', 'API Powerhouse', 'LLM Provider']
  },
  {
    id: 'perplexity',
    name: 'Perplexity AI',
    website: 'perplexity.ai',
    industry: 'AI Search & Enterprise Search',
    employeesCount: 220,
    pricingPlans: [
      { name: 'Free', price: '$0', period: 'monthly' },
      { name: 'Pro', price: '$20', period: 'monthly' },
      { name: 'Enterprise Pro', price: '$40', period: 'monthly' }
    ],
    features: ['Pro Search', 'Copilot System', 'Internal File Semantic Search', 'Multi-Model Switcher', 'Pages Publisher'],
    hiringStatus: 'Active',
    hiringStats: { engineering: 15, sales: 18, marketing: 8, others: 4 },
    recentHiringAlert: 'Expanding Enterprise Account Executives in NYC and West Coast hubs',
    techStack: ['Node.js', 'React', 'ElasticSearch', 'PyTorch', 'PostgreSQL', 'AWS'],
    marketCapOrFunding: '$9B Valuation',
    sentimentScore: 78,
    sentimentTimeline: [
      { month: 'Jan', score: 72 },
      { month: 'Feb', score: 75 },
      { month: 'Mar', score: 79 },
      { month: 'Apr', score: 77 },
      { month: 'May', score: 78 }
    ],
    launches: [
      { title: 'Perplexity Finance Analysis Center', date: '2025-11-20', impact: 'medium' },
      { title: 'Shopping Grounding Pro API', date: '2026-01-10', impact: 'high' },
      { title: 'Perplexity Enterprise Pro v2', date: '2026-04-05', impact: 'high' }
    ],
    tags: ['Search Grounding', 'Disruptor', 'Ad Network']
  },
  {
    id: 'cursor',
    name: 'Cursor (Anysphere)',
    website: 'cursor.com',
    industry: 'AI Code Editors',
    employeesCount: 65,
    pricingPlans: [
      { name: 'Hobby', price: '$0', period: 'monthly' },
      { name: 'Pro', price: '$20', period: 'monthly' },
      { name: 'Business', price: '$40', period: 'monthly' }
    ],
    features: ['Tab autocomplete', 'Composer multi-file edit', 'Smart Context indexing', 'Custom model endpoints', 'SSH integrations'],
    hiringStatus: 'Highly Selective',
    hiringStats: { engineering: 12, sales: 3, marketing: 1, others: 2 },
    recentHiringAlert: 'Targeting elite systems engineers and compiler experts',
    techStack: ['C++', 'TypeScript', 'Rust', 'VS Code Fork', 'Go', 'Docker'],
    marketCapOrFunding: '$2.5B Valuation',
    sentimentScore: 95,
    sentimentTimeline: [
      { month: 'Jan', score: 90 },
      { month: 'Feb', score: 92 },
      { month: 'Mar', score: 95 },
      { month: 'Apr', score: 94 },
      { month: 'May', score: 95 }
    ],
    launches: [
      { title: 'Composer v3 with Parallel Editing', date: '2025-08-30', impact: 'high' },
      { title: 'Team Space Isolation Framework', date: '2025-12-05', impact: 'medium' },
      { title: 'Cursor Agent Terminal execution', date: '2026-03-22', impact: 'high' }
    ],
    tags: ['Developer Favorite', 'SaaS Editor', 'Fast Execution']
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    website: 'anthropic.com',
    industry: 'AI Research & Safety',
    employeesCount: 950,
    pricingPlans: [
      { name: 'Claude Pro', price: '$20', period: 'monthly' },
      { name: 'Claude Team', price: '$30', period: 'monthly' },
      { name: 'Enterprise', price: 'Custom Pricing', period: 'custom' }
    ],
    features: ['Claude 3.5 Sonnet', 'Claude 3 Opus', 'Claude Artifacts', 'Computer Use API', 'Projects & Shared Context', 'JSON Validation Output'],
    hiringStatus: 'Steady Growth',
    hiringStats: { engineering: 32, sales: 14, marketing: 6, others: 10 },
    recentHiringAlert: 'Hiring Product Specialists to compete with OpenAI Assistants pricing',
    techStack: ['Python', 'TypeScript', 'Rust', 'JAX', 'S3', 'Kubernetes'],
    marketCapOrFunding: '$45B Valuation',
    sentimentScore: 89,
    sentimentTimeline: [
      { month: 'Jan', score: 85 },
      { month: 'Feb', score: 87 },
      { month: 'Mar', score: 88 },
      { month: 'Apr', score: 89 },
      { month: 'May', score: 89 }
    ],
    launches: [
      { title: 'Claude 3.5 Sonnet Upgrade', date: '2025-06-20', impact: 'high' },
      { title: 'Computer Use API integration', date: '2025-10-22', impact: 'high' },
      { title: 'Claude Artifacts Enterprise Shared Space', date: '2026-02-03', impact: 'medium' }
    ],
    tags: ['Safety First', 'Elite Reasoning', 'Code Specialist']
  }
];

let buyingSignals: BuyingSignal[] = [
  {
    id: 'sig-1',
    companyName: 'Salesforce Inc.',
    domain: 'salesforce.com',
    industry: 'Enterprise Software & CRM',
    signals: [
      'Posted 14 new Senior Engineers vacancies requiring advanced Claude 3.5 API and orchestration skills.',
      'Mentioned intent to deploy 100+ task-specific agent workflows in latest earnings transcript.',
      'Reduced contract size with custom system-integrator consultancy'
    ],
    urgencyScore: 92,
    confidenceScore: 88,
    opportunityValue: 450000,
    keyDecisionMakers: [
      { name: 'Marc Benioff', title: 'CEO' },
      { name: 'Clara Shih', title: 'CEO of Salesforce AI' }
    ],
    flag: 'hiring_surge',
    date: '2026-05-27',
    reasoning: 'The combination of executive language in public transcripts and dynamic hiring of agents-engineers demonstrates a heavy buy-intent for enterprise GTM automation tools.',
    recommendations: [
      'Send tailored battle card showing our custom agent deployment velocities compared to internal standard development.',
      'Contact the Engineering directors with pre-prepared prototype integration blueprint.'
    ]
  },
  {
    id: 'sig-2',
    companyName: 'Goldman Sachs Group',
    domain: 'goldmansachs.com',
    industry: 'Investment Banking & Finance',
    signals: [
      'Migrated internal research pipeline from standard web feeds to active search grounding APIs.',
      'Formed dedicated AI CoE (Center of Excellence) headed by new VP of Automation.',
      'Unusual search traffic spike on alternative database infrastructure'
    ],
    urgencyScore: 85,
    confidenceScore: 90,
    opportunityValue: 1200000,
    keyDecisionMakers: [
      { name: 'David Solomon', title: 'CEO' },
      { name: 'Marco Argenti', title: 'Chief Information Officer' }
    ],
    flag: 'tech_stack_migration',
    date: '2026-05-26',
    reasoning: 'Goldman Sachs is standardizing their backend AI grounding queries and requires robust SERP scraping and real-time enterprise monitoring capabilities to avoid halucination.',
    recommendations: [
      'Highlight our Bright Data live scraping integrations which ensure clean, licensed pipeline retrieval.',
      'Initiate enterprise sandbox trial offer directly to the CIO office.'
    ]
  },
  {
    id: 'sig-3',
    companyName: 'Snowflake Inc.',
    domain: 'snowflake.com',
    industry: 'Data Cloud & Storage',
    signals: [
      'Recruited 2 principal product leaders directly from OpenAI competitive intelligence sales team.',
      'Launched cloud-agent sandbox for internal corporate strategy analysis.',
      'Expanded internal tools budget authorization by 35%'
    ],
    urgencyScore: 78,
    confidenceScore: 82,
    opportunityValue: 350000,
    keyDecisionMakers: [
      { name: 'Sridhar Ramaswamy', title: 'CEO' },
      { name: 'Christian Kleinerman', title: 'EVP of Product Management' }
    ],
    flag: 'exec_hire',
    date: '2026-05-25',
    reasoning: 'Snowflake is assembling tools to defend and expand its transactional analytics core against competing data lake-houses. Exec-level hires indicate strategic platform migration decisions.',
    recommendations: [
      'Pitch custom market-intelligence dashboard API to competitive intelligence staff.',
      'Focus demos on agentic research capabilities for faster tactical intelligence parsing.'
    ]
  },
  {
    id: 'sig-4',
    companyName: 'Stripe, Inc.',
    domain: 'stripe.com',
    industry: 'Financial Technology / Payments',
    signals: [
      'Raised $1.2B strategic expansion debt round focused on AI billing systems.',
      'Internal engineering teams spike queries regarding browser scraping automation licenses.',
      'Registered domain names indicating localized competitor research project'
    ],
    urgencyScore: 96,
    confidenceScore: 95,
    opportunityValue: 750000,
    keyDecisionMakers: [
      { name: 'Patrick Collison', title: 'Co-Founder & CEO' },
      { name: 'Will Gaybrick', title: 'President of Product & Business' }
    ],
    flag: 'funding_round',
    date: '2026-05-28',
    reasoning: 'Stripe is deploying high-performance intelligence loops. The presence of strategic capital and scraping inquiries signals high propensity to license premium GTM intelligence tools.',
    recommendations: [
      'Deploy the SignalForge Enterprise GTM API demo to Stripe Strategy team.',
      'Promote custom Battle Cards highlighting automated objections updates for sales.'
    ]
  }
];

let battleCards: BattleCard[] = [
  {
    id: 'openai',
    competitorName: 'OpenAI',
    positioningSummary: 'Positioned as the definitive global pioneer of foundation models and API-driven enterprise intelligence ecosystems. Strengths in sheer capital, state-of-the-art reasoning, and deep developer mindshare.',
    strengths: [
      'Absolute market dominance with GPT-4o, O1, and O3 models.',
      'Immense developer ecosystem and partner integrations (Microsoft Azure standard).',
      'Advanced multimodal functionalities including raw speech streaming and high-quality vision.',
      'Exceptional performance on generic math, logic, and reasoning benchmarks.'
    ],
    weaknesses: [
      'Extremely high rate of model depreciation, leading to constant technical debt for clients.',
      'Complex enterprise pricing structure with variable token costs and rate limit tiers.',
      'Opaque data safety governance concerns; high enterprise security audit latency.',
      'Lack of real-time web-scraping grounding license packages out of the box.'
    ],
    keyDifferentiators: [
      'Unique pioneer capability (GPT Assistants API context memory).',
      'Strong enterprise security standard through custom Dedicated Instance deployments.'
    ],
    objectionHandling: [
      {
        objection: 'Our team prefers standardizing everything directly with OpenAI APIs for reliability.',
        counterPitch: 'OpenAI is a foundation. SignalForge AI layers custom Bright Data scraping, agent-specific battlecards, and custom real-time memory on top. Standard OpenAI requires weeks of specialized code to fetch live data without rate bottlenecks.'
      },
      {
        objection: 'Claude 3.5 Sonnet results are better for our developers than GPT-4o.',
        counterPitch: 'SignalForge is model-agnostic. We harness OpenAI, Gemini, and Claude simultaneously, routing tasks to the optimal model so you never have to pick an exclusive provider.'
      }
    ],
    positioningStrategy: 'Highlight our deep, out-of-the-box browser crawling capabilities that OpenAI lacks. Sell the GTM workflow and the direct competitive visualizations, rather than general intelligence APIs.',
    aiRecommendations: [
      'Target sales reps frustrated by GPT static limits.',
      'Offer zero-risk pilot showcasing instantaneous PDF search comparisons with real-time pricing data and custom battle cards.'
    ]
  },
  {
    id: 'perplexity',
    competitorName: 'Perplexity AI',
    positioningSummary: 'Enterprise-grade search engine looking to replace legacy information gatherers, financial research portals, and GTM query hubs with synthesized grounded pages.',
    strengths: [
      'Industry-leading retrieval speed and beautiful human-level search summarizations.',
      'Dynamic multi-model fallback options (Claude, GPT, Mistral).',
      'Lower enterprise subscription tier limits than custom database setups.'
    ],
    weaknesses: [
      'Limited workflow support; provides an answer but does not build operational assets like direct Battlecards.',
      'Severe scraping resistance issues and copyright litigation risks.',
      'Cannot run automated continuous GTM cron agents that output alerts into CRMs.'
    ],
    keyDifferentiators: [
      'Clean citational tracing of web material.',
      'Excellent financial metrics UI grounding with Perplexity Finance.'
    ],
    objectionHandling: [
      {
        objection: 'We already license Perplexity Enterprise Pro for our entire competitive marketing team.',
        counterPitch: 'Perplexity is a search box. It sits passively waiting for queries. SignalForge AI is a forge of continuous autonomous agents. It crawler-scrapes your competitors daily and pushes live Slack/CRM alerts automatically.'
      }
    ],
    positioningStrategy: 'Frames Perplexity as a research tool for search, and SignalForge AI as an active revenue-driving machine. Show clients how our automated battlecards integrate directly into HubSpot and Salesforce.',
    aiRecommendations: [
      'Demonstrate how SignalForge alerts trigger on competitor core pricing model changes before any analyst runs a manual search.'
    ]
  }
];

let intelligenceLogs: IntelligenceLog[] = [
  {
    id: 'log-1',
    type: 'pricing',
    title: 'Cursor Pricing Plan Adjustment Detected',
    text: 'Cursor updated their "Business" tier description. Added deep compiler-level isolation and enterprise SAML credentials as default features. Monthly cost remains $40, but strict high-speed usage limits were capped at 500 fast requests prior to throttling.',
    competitorName: 'Cursor (Anysphere)',
    timestamp: '10 Mins Ago',
    severity: 'high',
    source: 'Bright Data Scraper'
  },
  {
    id: 'log-2',
    type: 'launch',
    title: 'OpenAI SearchGPT Integration in ChatGPT Plus',
    text: 'Bright Data SERP crawls indicate SearchGPT widgets now take absolute precedence for query intents associated with commercial retail products, impacting high-volume e-commerce organic placement.',
    competitorName: 'OpenAI',
    timestamp: '45 Mins Ago',
    severity: 'medium',
    source: 'Bright Data SERP'
  },
  {
    id: 'log-3',
    type: 'hiring',
    title: 'Anthropic Hiring Spurt in Sales Operations',
    text: 'Detected 9 new job postings for Claude Enterprise Sales Operations Leads across Paris, London, and Munich, pointing to aggressive expansion into European mid-market accounts.',
    competitorName: 'Anthropic',
    timestamp: '2 Hours Ago',
    severity: 'high',
    source: 'Bright Data Browser'
  },
  {
    id: 'log-4',
    type: 'sentiment',
    title: 'Perplexity Search Bias Sentiment Shift',
    text: 'Analyzed 120 social citations regarding Perplexity Pages citations. Overall sentiment ticked down slightly (-4%) due to developer complaints of source citation duplication.',
    competitorName: 'Perplexity AI',
    timestamp: '5 Hours Ago',
    severity: 'info',
    source: 'SignalForge AI Agent'
  }
];

// Active Alert list for UI
let alerts: RealtimeFeedEvent[] = [
  {
    id: 'alert-1',
    type: 'signal_detected',
    message: 'CRITICAL BUYING SIGNAL: Stripe deployed browser crawler exploration licenses.',
    timestamp: 'Just Now',
    payload: { company: 'Stripe', score: 96 }
  },
  {
    id: 'alert-2',
    type: 'battlecard_updated',
    message: 'AUTOMATED BATTLE CARD: OpenAI position updated for SearchGPT live deployments.',
    timestamp: '3 Mins Ago',
    payload: { competitor: 'OpenAI' }
  },
  {
    id: 'alert-3',
    type: 'scraping_success',
    message: 'Bright Data Scraper successfully extracted pricing index for cursor.com.',
    timestamp: '10 Mins Ago'
  }
];

// Bright Data configurations
function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 4) { const p = address.split('.').map(Number); return p[0] === 10 || p[0] === 127 || p[0] === 0 || (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) || p[0] >= 224; }
  if (isIP(address) === 6) { const a = address.toLowerCase(); return a === '::' || a === '::1' || a.startsWith('fc') || a.startsWith('fd') || a.startsWith('fe80:') || a.startsWith('::ffff:127.'); }
  return true;
}
async function assertPublicTarget(target: URL): Promise<void> {
  if (!['https:', 'http:'].includes(target.protocol) || target.username || target.password) throw new Error('Use a public HTTP or HTTPS URL without embedded credentials.');
  const host = target.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) throw new Error('Private and local network targets are not allowed.');
  const records = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (!records.length || records.some(r => isPrivateAddress(r.address))) throw new Error('The target must resolve to a public internet address.');
}
async function retrievePublicPage(input: string): Promise<{url:string;html:string}> {
  let target = new URL(input);
  for (let i=0;i<=3;i++) {
    await assertPublicTarget(target);
    const response = await fetch(target, { redirect:'manual', signal:AbortSignal.timeout(12000), headers:{'User-Agent':'SignalForgeAI-Research/1.0','Accept':'text/html,application/xhtml+xml'} });
    if ([301,302,303,307,308].includes(response.status)) { const loc=response.headers.get('location'); if (!loc || i===3) throw new Error('The website redirected too many times.'); target=new URL(loc,target); continue; }
    if (!response.ok) throw new Error(`Website returned HTTP ${response.status}.`);
    const type=response.headers.get('content-type')||'';
    if (!type.includes('text/html') && !type.includes('application/xhtml+xml')) throw new Error('The supplied URL did not return an HTML page.');
    if (Number(response.headers.get('content-length')||0)>1500000) throw new Error('The page is too large to analyze (limit 1.5 MB).');
    return {url:target.toString(),html:(await response.text()).slice(0,1500000)};
  }
  throw new Error('Unable to retrieve the target website.');
}
function extractPageText(html:string) {
  const title=(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').trim().slice(0,240);
  const description=(html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1]||html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i)?.[1]||'').slice(0,500);
  const text=html.replace(/<(script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<(br|p|div|li|h[1-6]|section|article)[^>]*>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
  return {title,description,text:text.slice(0,18000)};
}

// Lazy initialization of Gemini
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY is not defined. Please add your key in the Secrets panel.');
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

async function generateResearchWithFallback(ai: GoogleGenAI, prompt: string) {
  const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
  let lastError: any;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const completion = await ai.models.generateContent({
          model,
          contents: prompt,
          config: { responseMimeType: 'application/json' }
        });
        return { completion, model };
      } catch (error: any) {
        lastError = error;
        const status = Number(error?.status ?? error?.statusCode ?? error?.code ?? error?.response?.status ?? error?.error?.code);
        const detail = String(error?.message ?? error?.error?.message ?? error ?? '').toLowerCase();
        const temporarilyUnavailable =
          status === 503 ||
          status === 502 ||
          status === 504 ||
          detail.includes('unavailable') ||
          detail.includes('high demand') ||
          detail.includes('overload') ||
          detail.includes('capacity');

        if (!temporarilyUnavailable) throw error;
        console.warn('Gemini model temporarily unavailable; trying fallback.', {
          model,
          attempt: attempt + 1,
          status: status || undefined
        });

        // One bounded exponential retry per model; never retry permanent 4xx errors.
        if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 800));
      }
    }
  }

  const detail = String(lastError?.message ?? lastError?.error?.message ?? '').trim();
  throw new Error(
    detail
      ? `Gemini is temporarily overloaded on the primary and fallback models. Please try again shortly. (Last response: ${detail.slice(0, 240)})`
      : 'Gemini is temporarily overloaded on the primary and fallback models. Please try again shortly.'
  );
}


type DatabaseQuery = ReturnType<typeof neon>;
let databaseClient: DatabaseQuery | null = null;
let databaseSchemaPromise: Promise<void> | null = null;
let legacyOwnershipMigrationComplete = false;
let legacyOwnershipMigrationAdminUserId = '';

function databaseConnectionString(): string | undefined {
  // Preview must never fall back to the shared Production database credentials.
  if (process.env.VERCEL_ENV === 'preview') {
    return process.env.VELTRIX_PREVIEW_APP_DATABASE_URL || undefined;
  }
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || undefined;
}

async function getDatabase(): Promise<DatabaseQuery> {
  const connectionString = databaseConnectionString();
  if (!connectionString) {
    const error: any = new Error('Persistent storage is not connected. Install Neon Postgres from the Vercel Marketplace and connect it to the Preview environment.');
    error.status = 503;
    throw error;
  }
  databaseClient ??= neon(connectionString);
  if (!databaseSchemaPromise) {
    databaseSchemaPromise = (async () => {
      const sql = databaseClient!;
      await sql`CREATE TABLE IF NOT EXISTS sf_competitors (
        id text PRIMARY KEY,
        name text NOT NULL,
        website text NOT NULL UNIQUE,
        industry text NOT NULL DEFAULT '',
        notes text NOT NULL DEFAULT '',
        profile jsonb NOT NULL DEFAULT '{}'::jsonb,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS sf_research_reports (
        id text PRIMARY KEY,
        competitor_id text REFERENCES sf_competitors(id) ON DELETE SET NULL,
        company text NOT NULL,
        url text NOT NULL,
        title text NOT NULL DEFAULT '',
        description text NOT NULL DEFAULT '',
        summary text NOT NULL,
        signals jsonb NOT NULL DEFAULT '[]'::jsonb,
        strengths jsonb NOT NULL DEFAULT '[]'::jsonb,
        risks jsonb NOT NULL DEFAULT '[]'::jsonb,
        evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
        source text NOT NULL DEFAULT 'Retrieved public webpage + Gemini',
        model text NOT NULL DEFAULT '',
        analyzed_at timestamptz NOT NULL DEFAULT now(),
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_research_reports_analyzed_idx ON sf_research_reports(analyzed_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_research_reports_competitor_idx ON sf_research_reports(competitor_id)`;
      await sql`CREATE TABLE IF NOT EXISTS sf_competitor_snapshots (
        id text PRIMARY KEY,
        competitor_id text NOT NULL REFERENCES sf_competitors(id) ON DELETE CASCADE,
        company text NOT NULL,
        website text NOT NULL,
        summary text NOT NULL,
        snapshot jsonb NOT NULL,
        changes jsonb NOT NULL DEFAULT '{}'::jsonb,
        source_pages jsonb NOT NULL DEFAULT '[]'::jsonb,
        snapshot_hash text NOT NULL,
        analyzed_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_competitor_snapshots_lookup_idx ON sf_competitor_snapshots(competitor_id, analyzed_at DESC)`;
      await sql`CREATE TABLE IF NOT EXISTS sf_users (
        id text PRIMARY KEY,
        email text NOT NULL UNIQUE,
        full_name text NOT NULL,
        password_hash text NOT NULL,
        system_role text NOT NULL DEFAULT 'user',
        status text NOT NULL DEFAULT 'active',
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`ALTER TABLE sf_users ADD COLUMN IF NOT EXISTS system_role text NOT NULL DEFAULT 'user'`;
      await sql`ALTER TABLE sf_users ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active'`;
      await sql`CREATE TABLE IF NOT EXISTS sf_organizations (
        id text PRIMARY KEY,
        name text NOT NULL,
        slug text NOT NULL UNIQUE,
        created_by text REFERENCES sf_users(id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS sf_org_members (
        id text PRIMARY KEY,
        organization_id text NOT NULL REFERENCES sf_organizations(id) ON DELETE CASCADE,
        user_id text NOT NULL REFERENCES sf_users(id) ON DELETE CASCADE,
        role text NOT NULL DEFAULT 'member',
        status text NOT NULL DEFAULT 'active',
        created_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (organization_id, user_id)
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_org_members_user_idx ON sf_org_members(user_id, created_at)`;
      await sql`CREATE TABLE IF NOT EXISTS sf_invitations (
        id text PRIMARY KEY,
        organization_id text NOT NULL REFERENCES sf_organizations(id) ON DELETE CASCADE,
        email text NOT NULL,
        role text NOT NULL DEFAULT 'member',
        token_hash text NOT NULL UNIQUE,
        created_by text REFERENCES sf_users(id) ON DELETE SET NULL,
        expires_at timestamptz NOT NULL,
        used_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_invitations_org_idx ON sf_invitations(organization_id, created_at DESC)`;
      await sql`CREATE TABLE IF NOT EXISTS sf_sessions (
        token_hash text PRIMARY KEY,
        user_id text NOT NULL REFERENCES sf_users(id) ON DELETE CASCADE,
        expires_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_sessions_expiry_idx ON sf_sessions(expires_at)`;

      // Retain previous account owner columns to safely migrate existing records.
      await sql`ALTER TABLE sf_competitors ADD COLUMN IF NOT EXISTS owner_user_id text REFERENCES sf_users(id) ON DELETE CASCADE`;
      await sql`ALTER TABLE sf_research_reports ADD COLUMN IF NOT EXISTS owner_user_id text REFERENCES sf_users(id) ON DELETE CASCADE`;
      await sql`ALTER TABLE sf_competitor_snapshots ADD COLUMN IF NOT EXISTS owner_user_id text REFERENCES sf_users(id) ON DELETE CASCADE`;
      // Legacy owner ids remain readable by the currently deployed production version.
      // Drop their cascade FKs: organization_id now owns shared-data deletion.
      await sql`ALTER TABLE sf_competitors DROP CONSTRAINT IF EXISTS sf_competitors_owner_user_id_fkey`;
      await sql`ALTER TABLE sf_research_reports DROP CONSTRAINT IF EXISTS sf_research_reports_owner_user_id_fkey`;
      await sql`ALTER TABLE sf_competitor_snapshots DROP CONSTRAINT IF EXISTS sf_competitor_snapshots_owner_user_id_fkey`;
      await sql`ALTER TABLE sf_competitors ADD COLUMN IF NOT EXISTS organization_id text REFERENCES sf_organizations(id) ON DELETE CASCADE`;
      await sql`ALTER TABLE sf_research_reports ADD COLUMN IF NOT EXISTS organization_id text REFERENCES sf_organizations(id) ON DELETE CASCADE`;
      await sql`ALTER TABLE sf_competitor_snapshots ADD COLUMN IF NOT EXISTS organization_id text REFERENCES sf_organizations(id) ON DELETE CASCADE`;

      // Tenant indexes ensure data can be shared inside one organization but not across clients.
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS sf_competitors_org_website_idx ON sf_competitors(organization_id, website)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_competitors_org_updated_idx ON sf_competitors(organization_id, updated_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_research_reports_org_analyzed_idx ON sf_research_reports(organization_id, analyzed_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_competitor_snapshots_org_analyzed_idx ON sf_competitor_snapshots(organization_id, analyzed_at DESC)`;

      // The original schema made website globally unique. A company may now be
      // saved independently by different accounts, so uniqueness is per owner.
      await sql`ALTER TABLE sf_competitors DROP CONSTRAINT IF EXISTS sf_competitors_website_key`;
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS sf_competitors_owner_website_idx ON sf_competitors(organization_id, website)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_competitors_owner_updated_idx ON sf_competitors(organization_id, updated_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_research_reports_owner_analyzed_idx ON sf_research_reports(organization_id, analyzed_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_competitor_snapshots_owner_analyzed_idx ON sf_competitor_snapshots(organization_id, analyzed_at DESC)`;
      await sql`CREATE TABLE IF NOT EXISTS sf_schema_migrations (
        migration_key text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE OR REPLACE FUNCTION veltrix_apply_tenant_ownership_migration(configured_admin_user_id text)
      RETURNS void
      LANGUAGE plpgsql
      AS $veltrix_migration$
      DECLARE
        user_row record;
        v_organization_id text;
        v_user_count integer;
        v_only_user_id text;
      BEGIN
        -- A transaction-scoped advisory lock serializes migration across cold Vercel instances.
        PERFORM pg_advisory_xact_lock(72412026, 1);

        IF NOT EXISTS (
          SELECT 1 FROM sf_schema_migrations WHERE migration_key = 'tenant_ownership_v1'
        ) THEN
          FOR user_row IN SELECT id, full_name FROM sf_users ORDER BY created_at ASC LOOP
            SELECT organization_id INTO v_organization_id
            FROM sf_org_members
            WHERE user_id = user_row.id AND status = 'active'
            ORDER BY created_at ASC
            LIMIT 1;

            IF v_organization_id IS NULL THEN
              v_organization_id := 'personal-' || user_row.id;
              INSERT INTO sf_organizations (id, name, slug, created_by)
              VALUES (
                v_organization_id,
                substring(COALESCE(NULLIF(btrim(user_row.full_name), ''), 'My') from 1 for 72) || ' Workspace',
                'workspace-' || substring(md5(user_row.id) from 1 for 16),
                user_row.id
              )
              ON CONFLICT (id) DO NOTHING;

              INSERT INTO sf_org_members (id, organization_id, user_id, role, status)
              VALUES ('personal-member-' || user_row.id, v_organization_id, user_row.id, 'owner', 'active')
              ON CONFLICT (organization_id, user_id) DO NOTHING;
            END IF;

            UPDATE sf_competitors
            SET organization_id = v_organization_id
            WHERE owner_user_id = user_row.id AND organization_id IS NULL;
            UPDATE sf_research_reports
            SET organization_id = v_organization_id
            WHERE owner_user_id = user_row.id AND organization_id IS NULL;
            UPDATE sf_competitor_snapshots
            SET organization_id = v_organization_id
            WHERE owner_user_id = user_row.id AND organization_id IS NULL;

            -- Keep legacy owner columns populated for compatibility with the prior release.
            UPDATE sf_competitors
            SET owner_user_id = user_row.id
            WHERE organization_id = v_organization_id AND owner_user_id IS NULL;
            UPDATE sf_research_reports
            SET owner_user_id = user_row.id
            WHERE organization_id = v_organization_id AND owner_user_id IS NULL;
            UPDATE sf_competitor_snapshots
            SET owner_user_id = user_row.id
            WHERE organization_id = v_organization_id AND owner_user_id IS NULL;
          END LOOP;

          SELECT COUNT(*)::integer, MIN(id) INTO v_user_count, v_only_user_id FROM sf_users;
          IF v_user_count = 1 THEN
            SELECT organization_id INTO v_organization_id
            FROM sf_org_members
            WHERE user_id = v_only_user_id
            ORDER BY created_at ASC
            LIMIT 1;

            IF v_organization_id IS NOT NULL THEN
              UPDATE sf_competitors SET organization_id = v_organization_id
              WHERE owner_user_id IS NULL AND organization_id IS NULL;
              UPDATE sf_research_reports SET organization_id = v_organization_id
              WHERE owner_user_id IS NULL AND organization_id IS NULL;
              UPDATE sf_competitor_snapshots SET organization_id = v_organization_id
              WHERE owner_user_id IS NULL AND organization_id IS NULL;

              UPDATE sf_competitors SET owner_user_id = v_only_user_id
              WHERE organization_id = v_organization_id AND owner_user_id IS NULL;
              UPDATE sf_research_reports SET owner_user_id = v_only_user_id
              WHERE organization_id = v_organization_id AND owner_user_id IS NULL;
              UPDATE sf_competitor_snapshots SET owner_user_id = v_only_user_id
              WHERE organization_id = v_organization_id AND owner_user_id IS NULL;
            END IF;
          ELSIF v_user_count > 1 THEN
            RAISE NOTICE 'VELTRIX has unassigned legacy records; they remain hidden until ownership is reviewed.';
          END IF;

          INSERT INTO sf_schema_migrations (migration_key)
          VALUES ('tenant_ownership_v1')
          ON CONFLICT (migration_key) DO NOTHING;
        END IF;

        -- Keep Super Admin provisioning responsive to an environment-variable change.
        IF COALESCE(configured_admin_user_id, '') <> '' THEN
          UPDATE sf_users
          SET system_role = 'user'
          WHERE system_role = 'super_admin' AND id <> configured_admin_user_id;
          UPDATE sf_users
          SET system_role = 'super_admin'
          WHERE id = configured_admin_user_id;
        END IF;
      END;
      $veltrix_migrationimport express from 'express';
import path from 'path';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { Competitor, BuyingSignal, IntelligenceLog, BattleCard, RealtimeFeedEvent } from './src/types';

// Load local development settings without replacing variables provided by Vercel or the host.
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

// Declare initial internal state
let competitors: Competitor[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    website: 'openai.com',
    industry: 'Artificial Intelligence',
    employeesCount: 1650,
    pricingPlans: [
      { name: 'Plus', price: '$20', period: 'monthly' },
      { name: 'Pro', price: '$200', period: 'monthly' },
      { name: 'Enterprise', price: 'Contact Sales', period: 'custom' }
    ],
    features: ['GPT-4o API', 'Embeddings', 'Custom GPTs', 'Assistants API', 'DALL-E 3', 'Realtime Audio API'],
    hiringStatus: 'High Volume',
    hiringStats: { engineering: 45, sales: 22, marketing: 12, others: 15 },
    recentHiringAlert: 'Surge in Research & Development hires within Reasoning/O1 architectures',
    techStack: ['Python', 'Kubernetes', 'PyTorch', 'Rust', 'Next.js', 'Redis'],
    marketCapOrFunding: '$150B Valuation',
    sentimentScore: 84,
    sentimentTimeline: [
      { month: 'Jan', score: 80 },
      { month: 'Feb', score: 82 },
      { month: 'Mar', score: 85 },
      { month: 'Apr', score: 81 },
      { month: 'May', score: 84 }
    ],
    launches: [
      { title: 'GPT-4o mini launch', date: '2025-07-18', impact: 'high' },
      { title: 'Realtime Voice WebAPI rollout', date: '2025-10-02', impact: 'medium' },
      { title: 'SearchGPT Live deployment', date: '2026-02-14', impact: 'high' }
    ],
    tags: ['Market Leader', 'API Powerhouse', 'LLM Provider']
  },
  {
    id: 'perplexity',
    name: 'Perplexity AI',
    website: 'perplexity.ai',
    industry: 'AI Search & Enterprise Search',
    employeesCount: 220,
    pricingPlans: [
      { name: 'Free', price: '$0', period: 'monthly' },
      { name: 'Pro', price: '$20', period: 'monthly' },
      { name: 'Enterprise Pro', price: '$40', period: 'monthly' }
    ],
    features: ['Pro Search', 'Copilot System', 'Internal File Semantic Search', 'Multi-Model Switcher', 'Pages Publisher'],
    hiringStatus: 'Active',
    hiringStats: { engineering: 15, sales: 18, marketing: 8, others: 4 },
    recentHiringAlert: 'Expanding Enterprise Account Executives in NYC and West Coast hubs',
    techStack: ['Node.js', 'React', 'ElasticSearch', 'PyTorch', 'PostgreSQL', 'AWS'],
    marketCapOrFunding: '$9B Valuation',
    sentimentScore: 78,
    sentimentTimeline: [
      { month: 'Jan', score: 72 },
      { month: 'Feb', score: 75 },
      { month: 'Mar', score: 79 },
      { month: 'Apr', score: 77 },
      { month: 'May', score: 78 }
    ],
    launches: [
      { title: 'Perplexity Finance Analysis Center', date: '2025-11-20', impact: 'medium' },
      { title: 'Shopping Grounding Pro API', date: '2026-01-10', impact: 'high' },
      { title: 'Perplexity Enterprise Pro v2', date: '2026-04-05', impact: 'high' }
    ],
    tags: ['Search Grounding', 'Disruptor', 'Ad Network']
  },
  {
    id: 'cursor',
    name: 'Cursor (Anysphere)',
    website: 'cursor.com',
    industry: 'AI Code Editors',
    employeesCount: 65,
    pricingPlans: [
      { name: 'Hobby', price: '$0', period: 'monthly' },
      { name: 'Pro', price: '$20', period: 'monthly' },
      { name: 'Business', price: '$40', period: 'monthly' }
    ],
    features: ['Tab autocomplete', 'Composer multi-file edit', 'Smart Context indexing', 'Custom model endpoints', 'SSH integrations'],
    hiringStatus: 'Highly Selective',
    hiringStats: { engineering: 12, sales: 3, marketing: 1, others: 2 },
    recentHiringAlert: 'Targeting elite systems engineers and compiler experts',
    techStack: ['C++', 'TypeScript', 'Rust', 'VS Code Fork', 'Go', 'Docker'],
    marketCapOrFunding: '$2.5B Valuation',
    sentimentScore: 95,
    sentimentTimeline: [
      { month: 'Jan', score: 90 },
      { month: 'Feb', score: 92 },
      { month: 'Mar', score: 95 },
      { month: 'Apr', score: 94 },
      { month: 'May', score: 95 }
    ],
    launches: [
      { title: 'Composer v3 with Parallel Editing', date: '2025-08-30', impact: 'high' },
      { title: 'Team Space Isolation Framework', date: '2025-12-05', impact: 'medium' },
      { title: 'Cursor Agent Terminal execution', date: '2026-03-22', impact: 'high' }
    ],
    tags: ['Developer Favorite', 'SaaS Editor', 'Fast Execution']
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    website: 'anthropic.com',
    industry: 'AI Research & Safety',
    employeesCount: 950,
    pricingPlans: [
      { name: 'Claude Pro', price: '$20', period: 'monthly' },
      { name: 'Claude Team', price: '$30', period: 'monthly' },
      { name: 'Enterprise', price: 'Custom Pricing', period: 'custom' }
    ],
    features: ['Claude 3.5 Sonnet', 'Claude 3 Opus', 'Claude Artifacts', 'Computer Use API', 'Projects & Shared Context', 'JSON Validation Output'],
    hiringStatus: 'Steady Growth',
    hiringStats: { engineering: 32, sales: 14, marketing: 6, others: 10 },
    recentHiringAlert: 'Hiring Product Specialists to compete with OpenAI Assistants pricing',
    techStack: ['Python', 'TypeScript', 'Rust', 'JAX', 'S3', 'Kubernetes'],
    marketCapOrFunding: '$45B Valuation',
    sentimentScore: 89,
    sentimentTimeline: [
      { month: 'Jan', score: 85 },
      { month: 'Feb', score: 87 },
      { month: 'Mar', score: 88 },
      { month: 'Apr', score: 89 },
      { month: 'May', score: 89 }
    ],
    launches: [
      { title: 'Claude 3.5 Sonnet Upgrade', date: '2025-06-20', impact: 'high' },
      { title: 'Computer Use API integration', date: '2025-10-22', impact: 'high' },
      { title: 'Claude Artifacts Enterprise Shared Space', date: '2026-02-03', impact: 'medium' }
    ],
    tags: ['Safety First', 'Elite Reasoning', 'Code Specialist']
  }
];

let buyingSignals: BuyingSignal[] = [
  {
    id: 'sig-1',
    companyName: 'Salesforce Inc.',
    domain: 'salesforce.com',
    industry: 'Enterprise Software & CRM',
    signals: [
      'Posted 14 new Senior Engineers vacancies requiring advanced Claude 3.5 API and orchestration skills.',
      'Mentioned intent to deploy 100+ task-specific agent workflows in latest earnings transcript.',
      'Reduced contract size with custom system-integrator consultancy'
    ],
    urgencyScore: 92,
    confidenceScore: 88,
    opportunityValue: 450000,
    keyDecisionMakers: [
      { name: 'Marc Benioff', title: 'CEO' },
      { name: 'Clara Shih', title: 'CEO of Salesforce AI' }
    ],
    flag: 'hiring_surge',
    date: '2026-05-27',
    reasoning: 'The combination of executive language in public transcripts and dynamic hiring of agents-engineers demonstrates a heavy buy-intent for enterprise GTM automation tools.',
    recommendations: [
      'Send tailored battle card showing our custom agent deployment velocities compared to internal standard development.',
      'Contact the Engineering directors with pre-prepared prototype integration blueprint.'
    ]
  },
  {
    id: 'sig-2',
    companyName: 'Goldman Sachs Group',
    domain: 'goldmansachs.com',
    industry: 'Investment Banking & Finance',
    signals: [
      'Migrated internal research pipeline from standard web feeds to active search grounding APIs.',
      'Formed dedicated AI CoE (Center of Excellence) headed by new VP of Automation.',
      'Unusual search traffic spike on alternative database infrastructure'
    ],
    urgencyScore: 85,
    confidenceScore: 90,
    opportunityValue: 1200000,
    keyDecisionMakers: [
      { name: 'David Solomon', title: 'CEO' },
      { name: 'Marco Argenti', title: 'Chief Information Officer' }
    ],
    flag: 'tech_stack_migration',
    date: '2026-05-26',
    reasoning: 'Goldman Sachs is standardizing their backend AI grounding queries and requires robust SERP scraping and real-time enterprise monitoring capabilities to avoid halucination.',
    recommendations: [
      'Highlight our Bright Data live scraping integrations which ensure clean, licensed pipeline retrieval.',
      'Initiate enterprise sandbox trial offer directly to the CIO office.'
    ]
  },
  {
    id: 'sig-3',
    companyName: 'Snowflake Inc.',
    domain: 'snowflake.com',
    industry: 'Data Cloud & Storage',
    signals: [
      'Recruited 2 principal product leaders directly from OpenAI competitive intelligence sales team.',
      'Launched cloud-agent sandbox for internal corporate strategy analysis.',
      'Expanded internal tools budget authorization by 35%'
    ],
    urgencyScore: 78,
    confidenceScore: 82,
    opportunityValue: 350000,
    keyDecisionMakers: [
      { name: 'Sridhar Ramaswamy', title: 'CEO' },
      { name: 'Christian Kleinerman', title: 'EVP of Product Management' }
    ],
    flag: 'exec_hire',
    date: '2026-05-25',
    reasoning: 'Snowflake is assembling tools to defend and expand its transactional analytics core against competing data lake-houses. Exec-level hires indicate strategic platform migration decisions.',
    recommendations: [
      'Pitch custom market-intelligence dashboard API to competitive intelligence staff.',
      'Focus demos on agentic research capabilities for faster tactical intelligence parsing.'
    ]
  },
  {
    id: 'sig-4',
    companyName: 'Stripe, Inc.',
    domain: 'stripe.com',
    industry: 'Financial Technology / Payments',
    signals: [
      'Raised $1.2B strategic expansion debt round focused on AI billing systems.',
      'Internal engineering teams spike queries regarding browser scraping automation licenses.',
      'Registered domain names indicating localized competitor research project'
    ],
    urgencyScore: 96,
    confidenceScore: 95,
    opportunityValue: 750000,
    keyDecisionMakers: [
      { name: 'Patrick Collison', title: 'Co-Founder & CEO' },
      { name: 'Will Gaybrick', title: 'President of Product & Business' }
    ],
    flag: 'funding_round',
    date: '2026-05-28',
    reasoning: 'Stripe is deploying high-performance intelligence loops. The presence of strategic capital and scraping inquiries signals high propensity to license premium GTM intelligence tools.',
    recommendations: [
      'Deploy the SignalForge Enterprise GTM API demo to Stripe Strategy team.',
      'Promote custom Battle Cards highlighting automated objections updates for sales.'
    ]
  }
];

let battleCards: BattleCard[] = [
  {
    id: 'openai',
    competitorName: 'OpenAI',
    positioningSummary: 'Positioned as the definitive global pioneer of foundation models and API-driven enterprise intelligence ecosystems. Strengths in sheer capital, state-of-the-art reasoning, and deep developer mindshare.',
    strengths: [
      'Absolute market dominance with GPT-4o, O1, and O3 models.',
      'Immense developer ecosystem and partner integrations (Microsoft Azure standard).',
      'Advanced multimodal functionalities including raw speech streaming and high-quality vision.',
      'Exceptional performance on generic math, logic, and reasoning benchmarks.'
    ],
    weaknesses: [
      'Extremely high rate of model depreciation, leading to constant technical debt for clients.',
      'Complex enterprise pricing structure with variable token costs and rate limit tiers.',
      'Opaque data safety governance concerns; high enterprise security audit latency.',
      'Lack of real-time web-scraping grounding license packages out of the box.'
    ],
    keyDifferentiators: [
      'Unique pioneer capability (GPT Assistants API context memory).',
      'Strong enterprise security standard through custom Dedicated Instance deployments.'
    ],
    objectionHandling: [
      {
        objection: 'Our team prefers standardizing everything directly with OpenAI APIs for reliability.',
        counterPitch: 'OpenAI is a foundation. SignalForge AI layers custom Bright Data scraping, agent-specific battlecards, and custom real-time memory on top. Standard OpenAI requires weeks of specialized code to fetch live data without rate bottlenecks.'
      },
      {
        objection: 'Claude 3.5 Sonnet results are better for our developers than GPT-4o.',
        counterPitch: 'SignalForge is model-agnostic. We harness OpenAI, Gemini, and Claude simultaneously, routing tasks to the optimal model so you never have to pick an exclusive provider.'
      }
    ],
    positioningStrategy: 'Highlight our deep, out-of-the-box browser crawling capabilities that OpenAI lacks. Sell the GTM workflow and the direct competitive visualizations, rather than general intelligence APIs.',
    aiRecommendations: [
      'Target sales reps frustrated by GPT static limits.',
      'Offer zero-risk pilot showcasing instantaneous PDF search comparisons with real-time pricing data and custom battle cards.'
    ]
  },
  {
    id: 'perplexity',
    competitorName: 'Perplexity AI',
    positioningSummary: 'Enterprise-grade search engine looking to replace legacy information gatherers, financial research portals, and GTM query hubs with synthesized grounded pages.',
    strengths: [
      'Industry-leading retrieval speed and beautiful human-level search summarizations.',
      'Dynamic multi-model fallback options (Claude, GPT, Mistral).',
      'Lower enterprise subscription tier limits than custom database setups.'
    ],
    weaknesses: [
      'Limited workflow support; provides an answer but does not build operational assets like direct Battlecards.',
      'Severe scraping resistance issues and copyright litigation risks.',
      'Cannot run automated continuous GTM cron agents that output alerts into CRMs.'
    ],
    keyDifferentiators: [
      'Clean citational tracing of web material.',
      'Excellent financial metrics UI grounding with Perplexity Finance.'
    ],
    objectionHandling: [
      {
        objection: 'We already license Perplexity Enterprise Pro for our entire competitive marketing team.',
        counterPitch: 'Perplexity is a search box. It sits passively waiting for queries. SignalForge AI is a forge of continuous autonomous agents. It crawler-scrapes your competitors daily and pushes live Slack/CRM alerts automatically.'
      }
    ],
    positioningStrategy: 'Frames Perplexity as a research tool for search, and SignalForge AI as an active revenue-driving machine. Show clients how our automated battlecards integrate directly into HubSpot and Salesforce.',
    aiRecommendations: [
      'Demonstrate how SignalForge alerts trigger on competitor core pricing model changes before any analyst runs a manual search.'
    ]
  }
];

let intelligenceLogs: IntelligenceLog[] = [
  {
    id: 'log-1',
    type: 'pricing',
    title: 'Cursor Pricing Plan Adjustment Detected',
    text: 'Cursor updated their "Business" tier description. Added deep compiler-level isolation and enterprise SAML credentials as default features. Monthly cost remains $40, but strict high-speed usage limits were capped at 500 fast requests prior to throttling.',
    competitorName: 'Cursor (Anysphere)',
    timestamp: '10 Mins Ago',
    severity: 'high',
    source: 'Bright Data Scraper'
  },
  {
    id: 'log-2',
    type: 'launch',
    title: 'OpenAI SearchGPT Integration in ChatGPT Plus',
    text: 'Bright Data SERP crawls indicate SearchGPT widgets now take absolute precedence for query intents associated with commercial retail products, impacting high-volume e-commerce organic placement.',
    competitorName: 'OpenAI',
    timestamp: '45 Mins Ago',
    severity: 'medium',
    source: 'Bright Data SERP'
  },
  {
    id: 'log-3',
    type: 'hiring',
    title: 'Anthropic Hiring Spurt in Sales Operations',
    text: 'Detected 9 new job postings for Claude Enterprise Sales Operations Leads across Paris, London, and Munich, pointing to aggressive expansion into European mid-market accounts.',
    competitorName: 'Anthropic',
    timestamp: '2 Hours Ago',
    severity: 'high',
    source: 'Bright Data Browser'
  },
  {
    id: 'log-4',
    type: 'sentiment',
    title: 'Perplexity Search Bias Sentiment Shift',
    text: 'Analyzed 120 social citations regarding Perplexity Pages citations. Overall sentiment ticked down slightly (-4%) due to developer complaints of source citation duplication.',
    competitorName: 'Perplexity AI',
    timestamp: '5 Hours Ago',
    severity: 'info',
    source: 'SignalForge AI Agent'
  }
];

// Active Alert list for UI
let alerts: RealtimeFeedEvent[] = [
  {
    id: 'alert-1',
    type: 'signal_detected',
    message: 'CRITICAL BUYING SIGNAL: Stripe deployed browser crawler exploration licenses.',
    timestamp: 'Just Now',
    payload: { company: 'Stripe', score: 96 }
  },
  {
    id: 'alert-2',
    type: 'battlecard_updated',
    message: 'AUTOMATED BATTLE CARD: OpenAI position updated for SearchGPT live deployments.',
    timestamp: '3 Mins Ago',
    payload: { competitor: 'OpenAI' }
  },
  {
    id: 'alert-3',
    type: 'scraping_success',
    message: 'Bright Data Scraper successfully extracted pricing index for cursor.com.',
    timestamp: '10 Mins Ago'
  }
];

// Bright Data configurations
function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 4) { const p = address.split('.').map(Number); return p[0] === 10 || p[0] === 127 || p[0] === 0 || (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) || p[0] >= 224; }
  if (isIP(address) === 6) { const a = address.toLowerCase(); return a === '::' || a === '::1' || a.startsWith('fc') || a.startsWith('fd') || a.startsWith('fe80:') || a.startsWith('::ffff:127.'); }
  return true;
}
async function assertPublicTarget(target: URL): Promise<void> {
  if (!['https:', 'http:'].includes(target.protocol) || target.username || target.password) throw new Error('Use a public HTTP or HTTPS URL without embedded credentials.');
  const host = target.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) throw new Error('Private and local network targets are not allowed.');
  const records = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (!records.length || records.some(r => isPrivateAddress(r.address))) throw new Error('The target must resolve to a public internet address.');
}
async function retrievePublicPage(input: string): Promise<{url:string;html:string}> {
  let target = new URL(input);
  for (let i=0;i<=3;i++) {
    await assertPublicTarget(target);
    const response = await fetch(target, { redirect:'manual', signal:AbortSignal.timeout(12000), headers:{'User-Agent':'SignalForgeAI-Research/1.0','Accept':'text/html,application/xhtml+xml'} });
    if ([301,302,303,307,308].includes(response.status)) { const loc=response.headers.get('location'); if (!loc || i===3) throw new Error('The website redirected too many times.'); target=new URL(loc,target); continue; }
    if (!response.ok) throw new Error(`Website returned HTTP ${response.status}.`);
    const type=response.headers.get('content-type')||'';
    if (!type.includes('text/html') && !type.includes('application/xhtml+xml')) throw new Error('The supplied URL did not return an HTML page.');
    if (Number(response.headers.get('content-length')||0)>1500000) throw new Error('The page is too large to analyze (limit 1.5 MB).');
    return {url:target.toString(),html:(await response.text()).slice(0,1500000)};
  }
  throw new Error('Unable to retrieve the target website.');
}
function extractPageText(html:string) {
  const title=(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').trim().slice(0,240);
  const description=(html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1]||html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i)?.[1]||'').slice(0,500);
  const text=html.replace(/<(script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<(br|p|div|li|h[1-6]|section|article)[^>]*>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
  return {title,description,text:text.slice(0,18000)};
}

// Lazy initialization of Gemini
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY is not defined. Please add your key in the Secrets panel.');
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

async function generateResearchWithFallback(ai: GoogleGenAI, prompt: string) {
  const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
  let lastError: any;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const completion = await ai.models.generateContent({
          model,
          contents: prompt,
          config: { responseMimeType: 'application/json' }
        });
        return { completion, model };
      } catch (error: any) {
        lastError = error;
        const status = Number(error?.status ?? error?.statusCode ?? error?.code ?? error?.response?.status ?? error?.error?.code);
        const detail = String(error?.message ?? error?.error?.message ?? error ?? '').toLowerCase();
        const temporarilyUnavailable =
          status === 503 ||
          status === 502 ||
          status === 504 ||
          detail.includes('unavailable') ||
          detail.includes('high demand') ||
          detail.includes('overload') ||
          detail.includes('capacity');

        if (!temporarilyUnavailable) throw error;
        console.warn('Gemini model temporarily unavailable; trying fallback.', {
          model,
          attempt: attempt + 1,
          status: status || undefined
        });

        // One bounded exponential retry per model; never retry permanent 4xx errors.
        if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 800));
      }
    }
  }

  const detail = String(lastError?.message ?? lastError?.error?.message ?? '').trim();
  throw new Error(
    detail
      ? `Gemini is temporarily overloaded on the primary and fallback models. Please try again shortly. (Last response: ${detail.slice(0, 240)})`
      : 'Gemini is temporarily overloaded on the primary and fallback models. Please try again shortly.'
  );
}


type DatabaseQuery = ReturnType<typeof neon>;
let databaseClient: DatabaseQuery | null = null;
let databaseSchemaPromise: Promise<void> | null = null;
let legacyOwnershipMigrationComplete = false;
let legacyOwnershipMigrationAdminUserId = '';

function databaseConnectionString(): string | undefined {
  // Preview must never fall back to the shared Production database credentials.
  if (process.env.VERCEL_ENV === 'preview') {
    return process.env.VELTRIX_PREVIEW_APP_DATABASE_URL || undefined;
  }
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || undefined;
}

async function getDatabase(): Promise<DatabaseQuery> {
  const connectionString = databaseConnectionString();
  if (!connectionString) {
    const error: any = new Error('Persistent storage is not connected. Install Neon Postgres from the Vercel Marketplace and connect it to the Preview environment.');
    error.status = 503;
    throw error;
  }
  databaseClient ??= neon(connectionString);
  if (!databaseSchemaPromise) {
    databaseSchemaPromise = (async () => {
      const sql = databaseClient!;
      await sql`CREATE TABLE IF NOT EXISTS sf_competitors (
        id text PRIMARY KEY,
        name text NOT NULL,
        website text NOT NULL UNIQUE,
        industry text NOT NULL DEFAULT '',
        notes text NOT NULL DEFAULT '',
        profile jsonb NOT NULL DEFAULT '{}'::jsonb,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS sf_research_reports (
        id text PRIMARY KEY,
        competitor_id text REFERENCES sf_competitors(id) ON DELETE SET NULL,
        company text NOT NULL,
        url text NOT NULL,
        title text NOT NULL DEFAULT '',
        description text NOT NULL DEFAULT '',
        summary text NOT NULL,
        signals jsonb NOT NULL DEFAULT '[]'::jsonb,
        strengths jsonb NOT NULL DEFAULT '[]'::jsonb,
        risks jsonb NOT NULL DEFAULT '[]'::jsonb,
        evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
        source text NOT NULL DEFAULT 'Retrieved public webpage + Gemini',
        model text NOT NULL DEFAULT '',
        analyzed_at timestamptz NOT NULL DEFAULT now(),
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_research_reports_analyzed_idx ON sf_research_reports(analyzed_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_research_reports_competitor_idx ON sf_research_reports(competitor_id)`;
      await sql`CREATE TABLE IF NOT EXISTS sf_competitor_snapshots (
        id text PRIMARY KEY,
        competitor_id text NOT NULL REFERENCES sf_competitors(id) ON DELETE CASCADE,
        company text NOT NULL,
        website text NOT NULL,
        summary text NOT NULL,
        snapshot jsonb NOT NULL,
        changes jsonb NOT NULL DEFAULT '{}'::jsonb,
        source_pages jsonb NOT NULL DEFAULT '[]'::jsonb,
        snapshot_hash text NOT NULL,
        analyzed_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_competitor_snapshots_lookup_idx ON sf_competitor_snapshots(competitor_id, analyzed_at DESC)`;
      await sql`CREATE TABLE IF NOT EXISTS sf_users (
        id text PRIMARY KEY,
        email text NOT NULL UNIQUE,
        full_name text NOT NULL,
        password_hash text NOT NULL,
        system_role text NOT NULL DEFAULT 'user',
        status text NOT NULL DEFAULT 'active',
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`ALTER TABLE sf_users ADD COLUMN IF NOT EXISTS system_role text NOT NULL DEFAULT 'user'`;
      await sql`ALTER TABLE sf_users ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active'`;
      await sql`CREATE TABLE IF NOT EXISTS sf_organizations (
        id text PRIMARY KEY,
        name text NOT NULL,
        slug text NOT NULL UNIQUE,
        created_by text REFERENCES sf_users(id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS sf_org_members (
        id text PRIMARY KEY,
        organization_id text NOT NULL REFERENCES sf_organizations(id) ON DELETE CASCADE,
        user_id text NOT NULL REFERENCES sf_users(id) ON DELETE CASCADE,
        role text NOT NULL DEFAULT 'member',
        status text NOT NULL DEFAULT 'active',
        created_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (organization_id, user_id)
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_org_members_user_idx ON sf_org_members(user_id, created_at)`;
      await sql`CREATE TABLE IF NOT EXISTS sf_invitations (
        id text PRIMARY KEY,
        organization_id text NOT NULL REFERENCES sf_organizations(id) ON DELETE CASCADE,
        email text NOT NULL,
        role text NOT NULL DEFAULT 'member',
        token_hash text NOT NULL UNIQUE,
        created_by text REFERENCES sf_users(id) ON DELETE SET NULL,
        expires_at timestamptz NOT NULL,
        used_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_invitations_org_idx ON sf_invitations(organization_id, created_at DESC)`;
      await sql`CREATE TABLE IF NOT EXISTS sf_sessions (
        token_hash text PRIMARY KEY,
        user_id text NOT NULL REFERENCES sf_users(id) ON DELETE CASCADE,
        expires_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_sessions_expiry_idx ON sf_sessions(expires_at)`;

      // Retain previous account owner columns to safely migrate existing records.
      await sql`ALTER TABLE sf_competitors ADD COLUMN IF NOT EXISTS owner_user_id text REFERENCES sf_users(id) ON DELETE CASCADE`;
      await sql`ALTER TABLE sf_research_reports ADD COLUMN IF NOT EXISTS owner_user_id text REFERENCES sf_users(id) ON DELETE CASCADE`;
      await sql`ALTER TABLE sf_competitor_snapshots ADD COLUMN IF NOT EXISTS owner_user_id text REFERENCES sf_users(id) ON DELETE CASCADE`;
      // Legacy owner ids remain readable by the currently deployed production version.
      // Drop their cascade FKs: organization_id now owns shared-data deletion.
      await sql`ALTER TABLE sf_competitors DROP CONSTRAINT IF EXISTS sf_competitors_owner_user_id_fkey`;
      await sql`ALTER TABLE sf_research_reports DROP CONSTRAINT IF EXISTS sf_research_reports_owner_user_id_fkey`;
      await sql`ALTER TABLE sf_competitor_snapshots DROP CONSTRAINT IF EXISTS sf_competitor_snapshots_owner_user_id_fkey`;
      await sql`ALTER TABLE sf_competitors ADD COLUMN IF NOT EXISTS organization_id text REFERENCES sf_organizations(id) ON DELETE CASCADE`;
      await sql`ALTER TABLE sf_research_reports ADD COLUMN IF NOT EXISTS organization_id text REFERENCES sf_organizations(id) ON DELETE CASCADE`;
      await sql`ALTER TABLE sf_competitor_snapshots ADD COLUMN IF NOT EXISTS organization_id text REFERENCES sf_organizations(id) ON DELETE CASCADE`;

      // Tenant indexes ensure data can be shared inside one organization but not across clients.
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS sf_competitors_org_website_idx ON sf_competitors(organization_id, website)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_competitors_org_updated_idx ON sf_competitors(organization_id, updated_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_research_reports_org_analyzed_idx ON sf_research_reports(organization_id, analyzed_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_competitor_snapshots_org_analyzed_idx ON sf_competitor_snapshots(organization_id, analyzed_at DESC)`;

      // The original schema made website globally unique. A company may now be
      // saved independently by different accounts, so uniqueness is per owner.
      await sql`ALTER TABLE sf_competitors DROP CONSTRAINT IF EXISTS sf_competitors_website_key`;
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS sf_competitors_owner_website_idx ON sf_competitors(organization_id, website)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_competitors_owner_updated_idx ON sf_competitors(organization_id, updated_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_research_reports_owner_analyzed_idx ON sf_research_reports(organization_id, analyzed_at DESC)`;
;

      await sql`CREATE OR REPLACE FUNCTION veltrix_delete_user(target_user_id text)
      RETURNS boolean
      LANGUAGE plpgsql
      AS $veltrix_delete$
      DECLARE
        target_role text;
        membership_row record;
        locked_role text;
        member_count integer;
        next_owner_id text;
      BEGIN
        SELECT system_role INTO target_role
        FROM sf_users
        WHERE id = target_user_id
        FOR UPDATE;

        IF NOT FOUND OR target_role = 'super_admin' THEN
          RETURN false;
        END IF;

        -- Lock each workspace before counting or changing memberships. The ordered
        -- traversal prevents two concurrent account deletions from taking org locks
        -- in opposite orders.
        FOR membership_row IN
          SELECT organization_id
          FROM sf_org_members
          WHERE user_id = target_user_id
          ORDER BY organization_id
        LOOP
          PERFORM 1 FROM sf_organizations
          WHERE id = membership_row.organization_id
          FOR UPDATE;

          SELECT role INTO locked_role
          FROM sf_org_members
          WHERE organization_id = membership_row.organization_id
            AND user_id = target_user_id
          FOR UPDATE;

          IF NOT FOUND THEN
            CONTINUE;
          END IF;

          SELECT COUNT(*)::integer INTO member_count
          FROM sf_org_members
          WHERE organization_id = membership_row.organization_id;

          IF member_count <= 1 THEN
            DELETE FROM sf_organizations WHERE id = membership_row.organization_id;
          ELSIF locked_role = 'owner' THEN
            next_owner_id := NULL;
            SELECT user_id INTO next_owner_id
            FROM sf_org_members
            WHERE organization_id = membership_row.organization_id
              AND user_id <> target_user_id
            ORDER BY CASE WHEN role = 'admin' THEN 0 ELSE 1 END, created_at ASC
            LIMIT 1
            FOR UPDATE;

            IF next_owner_id IS NOT NULL THEN
              UPDATE sf_org_members
              SET role = 'owner'
              WHERE organization_id = membership_row.organization_id
                AND user_id = next_owner_id;
            END IF;
          END IF;
        END LOOP;

        -- Legacy owner IDs are compatibility metadata, not tenant ownership.
        UPDATE sf_competitors SET owner_user_id = NULL WHERE owner_user_id = target_user_id;
        UPDATE sf_research_reports SET owner_user_id = NULL WHERE owner_user_id = target_user_id;
        UPDATE sf_competitor_snapshots SET owner_user_id = NULL WHERE owner_user_id = target_user_id;

        DELETE FROM sf_users WHERE id = target_user_id;
        RETURN FOUND;
      END;
      $veltrix_deleteimport express from 'express';
import path from 'path';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { Competitor, BuyingSignal, IntelligenceLog, BattleCard, RealtimeFeedEvent } from './src/types';

// Load local development settings without replacing variables provided by Vercel or the host.
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

// Declare initial internal state
let competitors: Competitor[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    website: 'openai.com',
    industry: 'Artificial Intelligence',
    employeesCount: 1650,
    pricingPlans: [
      { name: 'Plus', price: '$20', period: 'monthly' },
      { name: 'Pro', price: '$200', period: 'monthly' },
      { name: 'Enterprise', price: 'Contact Sales', period: 'custom' }
    ],
    features: ['GPT-4o API', 'Embeddings', 'Custom GPTs', 'Assistants API', 'DALL-E 3', 'Realtime Audio API'],
    hiringStatus: 'High Volume',
    hiringStats: { engineering: 45, sales: 22, marketing: 12, others: 15 },
    recentHiringAlert: 'Surge in Research & Development hires within Reasoning/O1 architectures',
    techStack: ['Python', 'Kubernetes', 'PyTorch', 'Rust', 'Next.js', 'Redis'],
    marketCapOrFunding: '$150B Valuation',
    sentimentScore: 84,
    sentimentTimeline: [
      { month: 'Jan', score: 80 },
      { month: 'Feb', score: 82 },
      { month: 'Mar', score: 85 },
      { month: 'Apr', score: 81 },
      { month: 'May', score: 84 }
    ],
    launches: [
      { title: 'GPT-4o mini launch', date: '2025-07-18', impact: 'high' },
      { title: 'Realtime Voice WebAPI rollout', date: '2025-10-02', impact: 'medium' },
      { title: 'SearchGPT Live deployment', date: '2026-02-14', impact: 'high' }
    ],
    tags: ['Market Leader', 'API Powerhouse', 'LLM Provider']
  },
  {
    id: 'perplexity',
    name: 'Perplexity AI',
    website: 'perplexity.ai',
    industry: 'AI Search & Enterprise Search',
    employeesCount: 220,
    pricingPlans: [
      { name: 'Free', price: '$0', period: 'monthly' },
      { name: 'Pro', price: '$20', period: 'monthly' },
      { name: 'Enterprise Pro', price: '$40', period: 'monthly' }
    ],
    features: ['Pro Search', 'Copilot System', 'Internal File Semantic Search', 'Multi-Model Switcher', 'Pages Publisher'],
    hiringStatus: 'Active',
    hiringStats: { engineering: 15, sales: 18, marketing: 8, others: 4 },
    recentHiringAlert: 'Expanding Enterprise Account Executives in NYC and West Coast hubs',
    techStack: ['Node.js', 'React', 'ElasticSearch', 'PyTorch', 'PostgreSQL', 'AWS'],
    marketCapOrFunding: '$9B Valuation',
    sentimentScore: 78,
    sentimentTimeline: [
      { month: 'Jan', score: 72 },
      { month: 'Feb', score: 75 },
      { month: 'Mar', score: 79 },
      { month: 'Apr', score: 77 },
      { month: 'May', score: 78 }
    ],
    launches: [
      { title: 'Perplexity Finance Analysis Center', date: '2025-11-20', impact: 'medium' },
      { title: 'Shopping Grounding Pro API', date: '2026-01-10', impact: 'high' },
      { title: 'Perplexity Enterprise Pro v2', date: '2026-04-05', impact: 'high' }
    ],
    tags: ['Search Grounding', 'Disruptor', 'Ad Network']
  },
  {
    id: 'cursor',
    name: 'Cursor (Anysphere)',
    website: 'cursor.com',
    industry: 'AI Code Editors',
    employeesCount: 65,
    pricingPlans: [
      { name: 'Hobby', price: '$0', period: 'monthly' },
      { name: 'Pro', price: '$20', period: 'monthly' },
      { name: 'Business', price: '$40', period: 'monthly' }
    ],
    features: ['Tab autocomplete', 'Composer multi-file edit', 'Smart Context indexing', 'Custom model endpoints', 'SSH integrations'],
    hiringStatus: 'Highly Selective',
    hiringStats: { engineering: 12, sales: 3, marketing: 1, others: 2 },
    recentHiringAlert: 'Targeting elite systems engineers and compiler experts',
    techStack: ['C++', 'TypeScript', 'Rust', 'VS Code Fork', 'Go', 'Docker'],
    marketCapOrFunding: '$2.5B Valuation',
    sentimentScore: 95,
    sentimentTimeline: [
      { month: 'Jan', score: 90 },
      { month: 'Feb', score: 92 },
      { month: 'Mar', score: 95 },
      { month: 'Apr', score: 94 },
      { month: 'May', score: 95 }
    ],
    launches: [
      { title: 'Composer v3 with Parallel Editing', date: '2025-08-30', impact: 'high' },
      { title: 'Team Space Isolation Framework', date: '2025-12-05', impact: 'medium' },
      { title: 'Cursor Agent Terminal execution', date: '2026-03-22', impact: 'high' }
    ],
    tags: ['Developer Favorite', 'SaaS Editor', 'Fast Execution']
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    website: 'anthropic.com',
    industry: 'AI Research & Safety',
    employeesCount: 950,
    pricingPlans: [
      { name: 'Claude Pro', price: '$20', period: 'monthly' },
      { name: 'Claude Team', price: '$30', period: 'monthly' },
      { name: 'Enterprise', price: 'Custom Pricing', period: 'custom' }
    ],
    features: ['Claude 3.5 Sonnet', 'Claude 3 Opus', 'Claude Artifacts', 'Computer Use API', 'Projects & Shared Context', 'JSON Validation Output'],
    hiringStatus: 'Steady Growth',
    hiringStats: { engineering: 32, sales: 14, marketing: 6, others: 10 },
    recentHiringAlert: 'Hiring Product Specialists to compete with OpenAI Assistants pricing',
    techStack: ['Python', 'TypeScript', 'Rust', 'JAX', 'S3', 'Kubernetes'],
    marketCapOrFunding: '$45B Valuation',
    sentimentScore: 89,
    sentimentTimeline: [
      { month: 'Jan', score: 85 },
      { month: 'Feb', score: 87 },
      { month: 'Mar', score: 88 },
      { month: 'Apr', score: 89 },
      { month: 'May', score: 89 }
    ],
    launches: [
      { title: 'Claude 3.5 Sonnet Upgrade', date: '2025-06-20', impact: 'high' },
      { title: 'Computer Use API integration', date: '2025-10-22', impact: 'high' },
      { title: 'Claude Artifacts Enterprise Shared Space', date: '2026-02-03', impact: 'medium' }
    ],
    tags: ['Safety First', 'Elite Reasoning', 'Code Specialist']
  }
];

let buyingSignals: BuyingSignal[] = [
  {
    id: 'sig-1',
    companyName: 'Salesforce Inc.',
    domain: 'salesforce.com',
    industry: 'Enterprise Software & CRM',
    signals: [
      'Posted 14 new Senior Engineers vacancies requiring advanced Claude 3.5 API and orchestration skills.',
      'Mentioned intent to deploy 100+ task-specific agent workflows in latest earnings transcript.',
      'Reduced contract size with custom system-integrator consultancy'
    ],
    urgencyScore: 92,
    confidenceScore: 88,
    opportunityValue: 450000,
    keyDecisionMakers: [
      { name: 'Marc Benioff', title: 'CEO' },
      { name: 'Clara Shih', title: 'CEO of Salesforce AI' }
    ],
    flag: 'hiring_surge',
    date: '2026-05-27',
    reasoning: 'The combination of executive language in public transcripts and dynamic hiring of agents-engineers demonstrates a heavy buy-intent for enterprise GTM automation tools.',
    recommendations: [
      'Send tailored battle card showing our custom agent deployment velocities compared to internal standard development.',
      'Contact the Engineering directors with pre-prepared prototype integration blueprint.'
    ]
  },
  {
    id: 'sig-2',
    companyName: 'Goldman Sachs Group',
    domain: 'goldmansachs.com',
    industry: 'Investment Banking & Finance',
    signals: [
      'Migrated internal research pipeline from standard web feeds to active search grounding APIs.',
      'Formed dedicated AI CoE (Center of Excellence) headed by new VP of Automation.',
      'Unusual search traffic spike on alternative database infrastructure'
    ],
    urgencyScore: 85,
    confidenceScore: 90,
    opportunityValue: 1200000,
    keyDecisionMakers: [
      { name: 'David Solomon', title: 'CEO' },
      { name: 'Marco Argenti', title: 'Chief Information Officer' }
    ],
    flag: 'tech_stack_migration',
    date: '2026-05-26',
    reasoning: 'Goldman Sachs is standardizing their backend AI grounding queries and requires robust SERP scraping and real-time enterprise monitoring capabilities to avoid halucination.',
    recommendations: [
      'Highlight our Bright Data live scraping integrations which ensure clean, licensed pipeline retrieval.',
      'Initiate enterprise sandbox trial offer directly to the CIO office.'
    ]
  },
  {
    id: 'sig-3',
    companyName: 'Snowflake Inc.',
    domain: 'snowflake.com',
    industry: 'Data Cloud & Storage',
    signals: [
      'Recruited 2 principal product leaders directly from OpenAI competitive intelligence sales team.',
      'Launched cloud-agent sandbox for internal corporate strategy analysis.',
      'Expanded internal tools budget authorization by 35%'
    ],
    urgencyScore: 78,
    confidenceScore: 82,
    opportunityValue: 350000,
    keyDecisionMakers: [
      { name: 'Sridhar Ramaswamy', title: 'CEO' },
      { name: 'Christian Kleinerman', title: 'EVP of Product Management' }
    ],
    flag: 'exec_hire',
    date: '2026-05-25',
    reasoning: 'Snowflake is assembling tools to defend and expand its transactional analytics core against competing data lake-houses. Exec-level hires indicate strategic platform migration decisions.',
    recommendations: [
      'Pitch custom market-intelligence dashboard API to competitive intelligence staff.',
      'Focus demos on agentic research capabilities for faster tactical intelligence parsing.'
    ]
  },
  {
    id: 'sig-4',
    companyName: 'Stripe, Inc.',
    domain: 'stripe.com',
    industry: 'Financial Technology / Payments',
    signals: [
      'Raised $1.2B strategic expansion debt round focused on AI billing systems.',
      'Internal engineering teams spike queries regarding browser scraping automation licenses.',
      'Registered domain names indicating localized competitor research project'
    ],
    urgencyScore: 96,
    confidenceScore: 95,
    opportunityValue: 750000,
    keyDecisionMakers: [
      { name: 'Patrick Collison', title: 'Co-Founder & CEO' },
      { name: 'Will Gaybrick', title: 'President of Product & Business' }
    ],
    flag: 'funding_round',
    date: '2026-05-28',
    reasoning: 'Stripe is deploying high-performance intelligence loops. The presence of strategic capital and scraping inquiries signals high propensity to license premium GTM intelligence tools.',
    recommendations: [
      'Deploy the SignalForge Enterprise GTM API demo to Stripe Strategy team.',
      'Promote custom Battle Cards highlighting automated objections updates for sales.'
    ]
  }
];

let battleCards: BattleCard[] = [
  {
    id: 'openai',
    competitorName: 'OpenAI',
    positioningSummary: 'Positioned as the definitive global pioneer of foundation models and API-driven enterprise intelligence ecosystems. Strengths in sheer capital, state-of-the-art reasoning, and deep developer mindshare.',
    strengths: [
      'Absolute market dominance with GPT-4o, O1, and O3 models.',
      'Immense developer ecosystem and partner integrations (Microsoft Azure standard).',
      'Advanced multimodal functionalities including raw speech streaming and high-quality vision.',
      'Exceptional performance on generic math, logic, and reasoning benchmarks.'
    ],
    weaknesses: [
      'Extremely high rate of model depreciation, leading to constant technical debt for clients.',
      'Complex enterprise pricing structure with variable token costs and rate limit tiers.',
      'Opaque data safety governance concerns; high enterprise security audit latency.',
      'Lack of real-time web-scraping grounding license packages out of the box.'
    ],
    keyDifferentiators: [
      'Unique pioneer capability (GPT Assistants API context memory).',
      'Strong enterprise security standard through custom Dedicated Instance deployments.'
    ],
    objectionHandling: [
      {
        objection: 'Our team prefers standardizing everything directly with OpenAI APIs for reliability.',
        counterPitch: 'OpenAI is a foundation. SignalForge AI layers custom Bright Data scraping, agent-specific battlecards, and custom real-time memory on top. Standard OpenAI requires weeks of specialized code to fetch live data without rate bottlenecks.'
      },
      {
        objection: 'Claude 3.5 Sonnet results are better for our developers than GPT-4o.',
        counterPitch: 'SignalForge is model-agnostic. We harness OpenAI, Gemini, and Claude simultaneously, routing tasks to the optimal model so you never have to pick an exclusive provider.'
      }
    ],
    positioningStrategy: 'Highlight our deep, out-of-the-box browser crawling capabilities that OpenAI lacks. Sell the GTM workflow and the direct competitive visualizations, rather than general intelligence APIs.',
    aiRecommendations: [
      'Target sales reps frustrated by GPT static limits.',
      'Offer zero-risk pilot showcasing instantaneous PDF search comparisons with real-time pricing data and custom battle cards.'
    ]
  },
  {
    id: 'perplexity',
    competitorName: 'Perplexity AI',
    positioningSummary: 'Enterprise-grade search engine looking to replace legacy information gatherers, financial research portals, and GTM query hubs with synthesized grounded pages.',
    strengths: [
      'Industry-leading retrieval speed and beautiful human-level search summarizations.',
      'Dynamic multi-model fallback options (Claude, GPT, Mistral).',
      'Lower enterprise subscription tier limits than custom database setups.'
    ],
    weaknesses: [
      'Limited workflow support; provides an answer but does not build operational assets like direct Battlecards.',
      'Severe scraping resistance issues and copyright litigation risks.',
      'Cannot run automated continuous GTM cron agents that output alerts into CRMs.'
    ],
    keyDifferentiators: [
      'Clean citational tracing of web material.',
      'Excellent financial metrics UI grounding with Perplexity Finance.'
    ],
    objectionHandling: [
      {
        objection: 'We already license Perplexity Enterprise Pro for our entire competitive marketing team.',
        counterPitch: 'Perplexity is a search box. It sits passively waiting for queries. SignalForge AI is a forge of continuous autonomous agents. It crawler-scrapes your competitors daily and pushes live Slack/CRM alerts automatically.'
      }
    ],
    positioningStrategy: 'Frames Perplexity as a research tool for search, and SignalForge AI as an active revenue-driving machine. Show clients how our automated battlecards integrate directly into HubSpot and Salesforce.',
    aiRecommendations: [
      'Demonstrate how SignalForge alerts trigger on competitor core pricing model changes before any analyst runs a manual search.'
    ]
  }
];

let intelligenceLogs: IntelligenceLog[] = [
  {
    id: 'log-1',
    type: 'pricing',
    title: 'Cursor Pricing Plan Adjustment Detected',
    text: 'Cursor updated their "Business" tier description. Added deep compiler-level isolation and enterprise SAML credentials as default features. Monthly cost remains $40, but strict high-speed usage limits were capped at 500 fast requests prior to throttling.',
    competitorName: 'Cursor (Anysphere)',
    timestamp: '10 Mins Ago',
    severity: 'high',
    source: 'Bright Data Scraper'
  },
  {
    id: 'log-2',
    type: 'launch',
    title: 'OpenAI SearchGPT Integration in ChatGPT Plus',
    text: 'Bright Data SERP crawls indicate SearchGPT widgets now take absolute precedence for query intents associated with commercial retail products, impacting high-volume e-commerce organic placement.',
    competitorName: 'OpenAI',
    timestamp: '45 Mins Ago',
    severity: 'medium',
    source: 'Bright Data SERP'
  },
  {
    id: 'log-3',
    type: 'hiring',
    title: 'Anthropic Hiring Spurt in Sales Operations',
    text: 'Detected 9 new job postings for Claude Enterprise Sales Operations Leads across Paris, London, and Munich, pointing to aggressive expansion into European mid-market accounts.',
    competitorName: 'Anthropic',
    timestamp: '2 Hours Ago',
    severity: 'high',
    source: 'Bright Data Browser'
  },
  {
    id: 'log-4',
    type: 'sentiment',
    title: 'Perplexity Search Bias Sentiment Shift',
    text: 'Analyzed 120 social citations regarding Perplexity Pages citations. Overall sentiment ticked down slightly (-4%) due to developer complaints of source citation duplication.',
    competitorName: 'Perplexity AI',
    timestamp: '5 Hours Ago',
    severity: 'info',
    source: 'SignalForge AI Agent'
  }
];

// Active Alert list for UI
let alerts: RealtimeFeedEvent[] = [
  {
    id: 'alert-1',
    type: 'signal_detected',
    message: 'CRITICAL BUYING SIGNAL: Stripe deployed browser crawler exploration licenses.',
    timestamp: 'Just Now',
    payload: { company: 'Stripe', score: 96 }
  },
  {
    id: 'alert-2',
    type: 'battlecard_updated',
    message: 'AUTOMATED BATTLE CARD: OpenAI position updated for SearchGPT live deployments.',
    timestamp: '3 Mins Ago',
    payload: { competitor: 'OpenAI' }
  },
  {
    id: 'alert-3',
    type: 'scraping_success',
    message: 'Bright Data Scraper successfully extracted pricing index for cursor.com.',
    timestamp: '10 Mins Ago'
  }
];

// Bright Data configurations
function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 4) { const p = address.split('.').map(Number); return p[0] === 10 || p[0] === 127 || p[0] === 0 || (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) || p[0] >= 224; }
  if (isIP(address) === 6) { const a = address.toLowerCase(); return a === '::' || a === '::1' || a.startsWith('fc') || a.startsWith('fd') || a.startsWith('fe80:') || a.startsWith('::ffff:127.'); }
  return true;
}
async function assertPublicTarget(target: URL): Promise<void> {
  if (!['https:', 'http:'].includes(target.protocol) || target.username || target.password) throw new Error('Use a public HTTP or HTTPS URL without embedded credentials.');
  const host = target.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) throw new Error('Private and local network targets are not allowed.');
  const records = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (!records.length || records.some(r => isPrivateAddress(r.address))) throw new Error('The target must resolve to a public internet address.');
}
async function retrievePublicPage(input: string): Promise<{url:string;html:string}> {
  let target = new URL(input);
  for (let i=0;i<=3;i++) {
    await assertPublicTarget(target);
    const response = await fetch(target, { redirect:'manual', signal:AbortSignal.timeout(12000), headers:{'User-Agent':'SignalForgeAI-Research/1.0','Accept':'text/html,application/xhtml+xml'} });
    if ([301,302,303,307,308].includes(response.status)) { const loc=response.headers.get('location'); if (!loc || i===3) throw new Error('The website redirected too many times.'); target=new URL(loc,target); continue; }
    if (!response.ok) throw new Error(`Website returned HTTP ${response.status}.`);
    const type=response.headers.get('content-type')||'';
    if (!type.includes('text/html') && !type.includes('application/xhtml+xml')) throw new Error('The supplied URL did not return an HTML page.');
    if (Number(response.headers.get('content-length')||0)>1500000) throw new Error('The page is too large to analyze (limit 1.5 MB).');
    return {url:target.toString(),html:(await response.text()).slice(0,1500000)};
  }
  throw new Error('Unable to retrieve the target website.');
}
function extractPageText(html:string) {
  const title=(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').trim().slice(0,240);
  const description=(html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1]||html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i)?.[1]||'').slice(0,500);
  const text=html.replace(/<(script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<(br|p|div|li|h[1-6]|section|article)[^>]*>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
  return {title,description,text:text.slice(0,18000)};
}

// Lazy initialization of Gemini
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY is not defined. Please add your key in the Secrets panel.');
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

async function generateResearchWithFallback(ai: GoogleGenAI, prompt: string) {
  const models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
  let lastError: any;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const completion = await ai.models.generateContent({
          model,
          contents: prompt,
          config: { responseMimeType: 'application/json' }
        });
        return { completion, model };
      } catch (error: any) {
        lastError = error;
        const status = Number(error?.status ?? error?.statusCode ?? error?.code ?? error?.response?.status ?? error?.error?.code);
        const detail = String(error?.message ?? error?.error?.message ?? error ?? '').toLowerCase();
        const temporarilyUnavailable =
          status === 503 ||
          status === 502 ||
          status === 504 ||
          detail.includes('unavailable') ||
          detail.includes('high demand') ||
          detail.includes('overload') ||
          detail.includes('capacity');

        if (!temporarilyUnavailable) throw error;
        console.warn('Gemini model temporarily unavailable; trying fallback.', {
          model,
          attempt: attempt + 1,
          status: status || undefined
        });

        // One bounded exponential retry per model; never retry permanent 4xx errors.
        if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 800));
      }
    }
  }

  const detail = String(lastError?.message ?? lastError?.error?.message ?? '').trim();
  throw new Error(
    detail
      ? `Gemini is temporarily overloaded on the primary and fallback models. Please try again shortly. (Last response: ${detail.slice(0, 240)})`
      : 'Gemini is temporarily overloaded on the primary and fallback models. Please try again shortly.'
  );
}


type DatabaseQuery = ReturnType<typeof neon>;
let databaseClient: DatabaseQuery | null = null;
let databaseSchemaPromise: Promise<void> | null = null;
let legacyOwnershipMigrationComplete = false;
let legacyOwnershipMigrationAdminUserId = '';

function databaseConnectionString(): string | undefined {
  // Preview must never fall back to the shared Production database credentials.
  if (process.env.VERCEL_ENV === 'preview') {
    return process.env.VELTRIX_PREVIEW_APP_DATABASE_URL || undefined;
  }
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || undefined;
}

async function getDatabase(): Promise<DatabaseQuery> {
  const connectionString = databaseConnectionString();
  if (!connectionString) {
    const error: any = new Error('Persistent storage is not connected. Install Neon Postgres from the Vercel Marketplace and connect it to the Preview environment.');
    error.status = 503;
    throw error;
  }
  databaseClient ??= neon(connectionString);
  if (!databaseSchemaPromise) {
    databaseSchemaPromise = (async () => {
      const sql = databaseClient!;
      await sql`CREATE TABLE IF NOT EXISTS sf_competitors (
        id text PRIMARY KEY,
        name text NOT NULL,
        website text NOT NULL UNIQUE,
        industry text NOT NULL DEFAULT '',
        notes text NOT NULL DEFAULT '',
        profile jsonb NOT NULL DEFAULT '{}'::jsonb,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS sf_research_reports (
        id text PRIMARY KEY,
        competitor_id text REFERENCES sf_competitors(id) ON DELETE SET NULL,
        company text NOT NULL,
        url text NOT NULL,
        title text NOT NULL DEFAULT '',
        description text NOT NULL DEFAULT '',
        summary text NOT NULL,
        signals jsonb NOT NULL DEFAULT '[]'::jsonb,
        strengths jsonb NOT NULL DEFAULT '[]'::jsonb,
        risks jsonb NOT NULL DEFAULT '[]'::jsonb,
        evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
        source text NOT NULL DEFAULT 'Retrieved public webpage + Gemini',
        model text NOT NULL DEFAULT '',
        analyzed_at timestamptz NOT NULL DEFAULT now(),
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_research_reports_analyzed_idx ON sf_research_reports(analyzed_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_research_reports_competitor_idx ON sf_research_reports(competitor_id)`;
      await sql`CREATE TABLE IF NOT EXISTS sf_competitor_snapshots (
        id text PRIMARY KEY,
        competitor_id text NOT NULL REFERENCES sf_competitors(id) ON DELETE CASCADE,
        company text NOT NULL,
        website text NOT NULL,
        summary text NOT NULL,
        snapshot jsonb NOT NULL,
        changes jsonb NOT NULL DEFAULT '{}'::jsonb,
        source_pages jsonb NOT NULL DEFAULT '[]'::jsonb,
        snapshot_hash text NOT NULL,
        analyzed_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_competitor_snapshots_lookup_idx ON sf_competitor_snapshots(competitor_id, analyzed_at DESC)`;
      await sql`CREATE TABLE IF NOT EXISTS sf_users (
        id text PRIMARY KEY,
        email text NOT NULL UNIQUE,
        full_name text NOT NULL,
        password_hash text NOT NULL,
        system_role text NOT NULL DEFAULT 'user',
        status text NOT NULL DEFAULT 'active',
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`ALTER TABLE sf_users ADD COLUMN IF NOT EXISTS system_role text NOT NULL DEFAULT 'user'`;
      await sql`ALTER TABLE sf_users ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active'`;
      await sql`CREATE TABLE IF NOT EXISTS sf_organizations (
        id text PRIMARY KEY,
        name text NOT NULL,
        slug text NOT NULL UNIQUE,
        created_by text REFERENCES sf_users(id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS sf_org_members (
        id text PRIMARY KEY,
        organization_id text NOT NULL REFERENCES sf_organizations(id) ON DELETE CASCADE,
        user_id text NOT NULL REFERENCES sf_users(id) ON DELETE CASCADE,
        role text NOT NULL DEFAULT 'member',
        status text NOT NULL DEFAULT 'active',
        created_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (organization_id, user_id)
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_org_members_user_idx ON sf_org_members(user_id, created_at)`;
      await sql`CREATE TABLE IF NOT EXISTS sf_invitations (
        id text PRIMARY KEY,
        organization_id text NOT NULL REFERENCES sf_organizations(id) ON DELETE CASCADE,
        email text NOT NULL,
        role text NOT NULL DEFAULT 'member',
        token_hash text NOT NULL UNIQUE,
        created_by text REFERENCES sf_users(id) ON DELETE SET NULL,
        expires_at timestamptz NOT NULL,
        used_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_invitations_org_idx ON sf_invitations(organization_id, created_at DESC)`;
      await sql`CREATE TABLE IF NOT EXISTS sf_sessions (
        token_hash text PRIMARY KEY,
        user_id text NOT NULL REFERENCES sf_users(id) ON DELETE CASCADE,
        expires_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sf_sessions_expiry_idx ON sf_sessions(expires_at)`;

      // Retain previous account owner columns to safely migrate existing records.
      await sql`ALTER TABLE sf_competitors ADD COLUMN IF NOT EXISTS owner_user_id text REFERENCES sf_users(id) ON DELETE CASCADE`;
      await sql`ALTER TABLE sf_research_reports ADD COLUMN IF NOT EXISTS owner_user_id text REFERENCES sf_users(id) ON DELETE CASCADE`;
      await sql`ALTER TABLE sf_competitor_snapshots ADD COLUMN IF NOT EXISTS owner_user_id text REFERENCES sf_users(id) ON DELETE CASCADE`;
      // Legacy owner ids remain readable by the currently deployed production version.
      // Drop their cascade FKs: organization_id now owns shared-data deletion.
      await sql`ALTER TABLE sf_competitors DROP CONSTRAINT IF EXISTS sf_competitors_owner_user_id_fkey`;
      await sql`ALTER TABLE sf_research_reports DROP CONSTRAINT IF EXISTS sf_research_reports_owner_user_id_fkey`;
      await sql`ALTER TABLE sf_competitor_snapshots DROP CONSTRAINT IF EXISTS sf_competitor_snapshots_owner_user_id_fkey`;
      await sql`ALTER TABLE sf_competitors ADD COLUMN IF NOT EXISTS organization_id text REFERENCES sf_organizations(id) ON DELETE CASCADE`;
      await sql`ALTER TABLE sf_research_reports ADD COLUMN IF NOT EXISTS organization_id text REFERENCES sf_organizations(id) ON DELETE CASCADE`;
      await sql`ALTER TABLE sf_competitor_snapshots ADD COLUMN IF NOT EXISTS organization_id text REFERENCES sf_organizations(id) ON DELETE CASCADE`;

      // Tenant indexes ensure data can be shared inside one organization but not across clients.
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS sf_competitors_org_website_idx ON sf_competitors(organization_id, website)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_competitors_org_updated_idx ON sf_competitors(organization_id, updated_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_research_reports_org_analyzed_idx ON sf_research_reports(organization_id, analyzed_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_competitor_snapshots_org_analyzed_idx ON sf_competitor_snapshots(organization_id, analyzed_at DESC)`;

      // The original schema made website globally unique. A company may now be
      // saved independently by different accounts, so uniqueness is per owner.
      await sql`ALTER TABLE sf_competitors DROP CONSTRAINT IF EXISTS sf_competitors_website_key`;
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS sf_competitors_owner_website_idx ON sf_competitors(organization_id, website)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_competitors_owner_updated_idx ON sf_competitors(organization_id, updated_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS sf_research_reports_owner_analyzed_idx ON sf_research_reports(organization_id, analyzed_at DESC)`;
;


    })().catch(error => {
      databaseSchemaPromise = null;
      throw error;
    });
  }
  await databaseSchemaPromise;
  await migrateLegacyOwnershipIfNeeded(databaseClient);
  return databaseClient;
}

function toSavedCompetitor(row: any) {
  return {
    id: row.id,
    name: row.name,
    website: row.website,
    industry: row.industry || '',
    notes: row.notes || '',
    reportCount: Number(row.report_count || 0),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : '',
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : ''
  };
}

function toResearchReport(row: any) {
  return {
    id: row.id,
    competitorId: row.competitor_id || null,
    company: row.company,
    url: row.url,
    title: row.title || '',
    description: row.description || '',
    summary: row.summary,
    signals: Array.isArray(row.signals) ? row.signals : [],
    strengths: Array.isArray(row.strengths) ? row.strengths : [],
    risks: Array.isArray(row.risks) ? row.risks : [],
    evidence: Array.isArray(row.evidence) ? row.evidence : [],
    source: row.source,
    model: row.model,
    analyzedAt: row.analyzed_at ? new Date(row.analyzed_at).toISOString() : ''
  };
}


function getBrightDataConfig() {
  const apiKey = process.env.BRIGHT_DATA_API_KEY;
  const datasetId = process.env.BRIGHT_DATA_FETCH_DATASET_ID;
  return { apiKey, datasetId, configured: Boolean(apiKey && datasetId) };
}

async function fetchBrightDataRecords(targetUrls: string[], apiKey: string, datasetId: string): Promise<any[]> {
  const endpoint = new URL('https://api.brightdata.com/datasets/v3/scrape');
  endpoint.searchParams.set('dataset_id', datasetId);
  endpoint.searchParams.set('format', 'json');
  endpoint.searchParams.set('include_errors', 'true');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    // Fetch API's dedicated Collect by URL dataset uses an array of URL objects.
    body: JSON.stringify(targetUrls.map(url => ({ url }))),
    signal: AbortSignal.timeout(50000)
  });

  const raw = await response.text();
  const contentType = response.headers.get('content-type') || 'unknown content type';
  let payload: any;
  try { payload = raw ? JSON.parse(raw) : null; }
  catch {
    const safeBody = raw.replaceAll(apiKey, '[redacted]').replace(/\s+/g, ' ').slice(0, 240);
    throw new Error(`Bright Data Fetch API returned non-JSON (HTTP ${response.status}, ${contentType}). Provider response: ${safeBody || '[empty body]'}`);
  }

  if (response.status === 202) {
    const snapshotId = typeof payload?.snapshot_id === 'string' ? payload.snapshot_id : '';
    throw new Error(
      snapshotId
        ? `Bright Data accepted the scan but it is still processing (snapshot ${snapshotId}). Retry the scan shortly; asynchronous result polling is not enabled in this Preview yet.`
        : 'Bright Data accepted the scan for background processing. Retry shortly.'
    );
  }

  if (!response.ok) {
    const detail = typeof payload?.error === 'string'
      ? payload.error
      : typeof payload?.message === 'string' ? payload.message : raw.slice(0, 260);
    throw new Error(`Bright Data Fetch API failed (HTTP ${response.status}): ${detail || 'The provider could not retrieve these pages.'}`);
  }

  const records = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.records)
        ? payload.records
        : null;
  if (!records) {
    const detail = typeof payload?.message === 'string' ? payload.message : 'Unexpected result format.';
    throw new Error(`Bright Data Fetch API did not return a record list. ${detail}`);
  }
  return records;
}

function parseBrightDataRecord(record: any) {
  const html = typeof record?.page_html === 'string'
    ? record.page_html
    : typeof record?.html === 'string' ? record.html : '';
  const extracted = html ? extractPageText(html) : null;
  const directText = [
    record?.markdown,
    record?.html2text,
    record?.text,
    record?.content
  ].find(value => typeof value === 'string' && value.trim().length > 0);
  return {
    title: String(record?.page_title || record?.title || extracted?.title || '').slice(0, 300),
    description: String(record?.meta_description || record?.description || extracted?.description || '').slice(0, 600),
    text: String(directText || extracted?.text || '').replace(/\s+/g, ' ').trim().slice(0, 9500)
  };
}

function compareSnapshotValues(previous: any | null, current: any) {
  if (!previous) {
    return {
      hasBaseline: false,
      message: 'First scan saved. Run another scan later to compare observed pricing and feature changes.',
      pricingAdded: [],
      pricingRemoved: [],
      featuresAdded: [],
      featuresRemoved: []
    };
  }
  const previousKinds = Array.isArray(previous.sourceKinds) ? [...previous.sourceKinds].sort() : [];
  const currentKinds = Array.isArray(current.sourceKinds) ? [...current.sourceKinds].sort() : [];
  if (previousKinds.length && currentKinds.length && previousKinds.join('|') !== currentKinds.join('|')) {
    return {
      hasBaseline: false,
      message: 'The latest scans retrieved different page types, so pricing and feature differences were not compared. Run another scan when the same source pages are available.',
      pricingAdded: [],
      pricingRemoved: [],
      featuresAdded: [],
      featuresRemoved: []
    };
  }
  const normalize = (values: unknown) => Array.isArray(values)
    ? values.filter((value): value is string => typeof value === 'string').map(value => value.trim()).filter(Boolean)
    : [];
  const diff = (before: string[], after: string[]) => {
    const beforeMap = new Map(before.map(value => [value.toLowerCase().replace(/\s+/g, ' '), value]));
    const afterMap = new Map(after.map(value => [value.toLowerCase().replace(/\s+/g, ' '), value]));
    return {
      added: [...afterMap.entries()].filter(([key]) => !beforeMap.has(key)).map(([, value]) => value).slice(0, 12),
      removed: [...beforeMap.entries()].filter(([key]) => !afterMap.has(key)).map(([, value]) => value).slice(0, 12)
    };
  };
  const pricing = diff(normalize(previous.pricing), normalize(current.pricing));
  const features = diff(normalize(previous.features), normalize(current.features));
  return {
    hasBaseline: true,
    message: 'Observed differences between the latest two scans. Review the source pages before treating these as confirmed product changes.',
    pricingAdded: pricing.added,
    pricingRemoved: pricing.removed,
    featuresAdded: features.added,
    featuresRemoved: features.removed
  };
}

function normalizeCompanyWebsite(input: unknown): string {
  if (typeof input !== 'string' || !input.trim() || input.length > 2048) {
    throw Object.assign(new Error('Enter a valid company website.'), { status: 400 });
  }
  let url: URL;
  try { url = new URL(input.trim().startsWith('http://') || input.trim().startsWith('https://') ? input.trim() : 'https://' + input.trim()); }
  catch { throw Object.assign(new Error('The company website URL is invalid.'), { status: 400 }); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw Object.assign(new Error('Use a public HTTP or HTTPS website URL.'), { status: 400 });
  }
  return url.origin.toLowerCase();
}

const liveResearchRateLimits = new Map<string, { count: number; resetAt: number }>();
const brightDataRateLimits = new Map<string, { count: number; resetAt: number }>();
const authRateLimits = new Map<string, { count: number; resetAt: number }>();


const AUTH_COOKIE = 'veltrix_session';
const AUTH_SESSION_MS = 14 * 24 * 60 * 60 * 1000;

function hashSessionToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function getRequestCookie(req: any, key: string): string | null {
  const header = typeof req.headers.cookie === 'string' ? req.headers.cookie : '';
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === key) return rest.join('=') || null;
  }
  return null;
}

function writeSessionCookie(req: any, res: any, token: string) {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '');
  const secure = req.secure || forwardedProto.split(',')[0].trim() === 'https';
  const flags = ['Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${Math.floor(AUTH_SESSION_MS / 1000)}`];
  if (secure) flags.push('Secure');
  res.setHeader('Set-Cookie', `${AUTH_COOKIE}=${token}; ${flags.join('; ')}`);
}

function clearSessionCookie(req: any, res: any) {
  const secure = req.secure || String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
  const flags = ['Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (secure) flags.push('Secure');
  res.setHeader('Set-Cookie', `${AUTH_COOKIE}=; ${flags.join('; ')}`);
}

function passwordDigest(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve(key as Buffer));
  });
}

async function createPasswordHash(password: string) {
  const salt = randomBytes(16).toString('hex');
  const digest = await passwordDigest(password, salt);
  return `${salt}:${digest.toString('hex')}`;
}

async function verifyPassword(password: string, stored: string) {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex || !/^[a-f0-9]{128}$/i.test(expectedHex)) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = await passwordDigest(password, salt);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function allowAuthAttempt(req: any, bucket: string, maximum: number, windowMs: number) {
  const forwarded = req.headers['x-forwarded-for'];
  const address = String(Array.isArray(forwarded) ? forwarded[0] : forwarded || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
  const key = `${bucket}:${address}`;
  const now = Date.now();
  const entry = authRateLimits.get(key);
  if (entry && entry.resetAt > now && entry.count >= maximum) return false;
  if (!entry || entry.resetAt <= now) authRateLimits.set(key, { count: 1, resetAt: now + windowMs });
  else authRateLimits.set(key, { count: entry.count + 1, resetAt: entry.resetAt });
  return true;
}

async function issueUserSession(db: DatabaseQuery, userId: string, req: any, res: any) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + AUTH_SESSION_MS);
  await db`INSERT INTO sf_sessions (token_hash, user_id, expires_at) VALUES (${hashSessionToken(token)}, ${userId}, ${expiresAt.toISOString()})`;
  writeSessionCookie(req, res, token);
}

async function getUserAccessById(db: DatabaseQuery, userId: string) {
  const rows = await db`
    SELECT u.id, u.email, u.full_name, u.system_role, u.status,
      m.organization_id, m.role AS organization_role, o.name AS organization_name
    FROM sf_users u
    JOIN sf_org_members m ON m.user_id = u.id AND m.status = 'active'
    JOIN sf_organizations o ON o.id = m.organization_id
    WHERE u.id = ${userId} AND u.status = 'active'
    ORDER BY m.created_at DESC
    LIMIT 1
  ` as any[];
  const row = rows[0];
  return row ? {
    id: String(row.id), email: String(row.email), fullName: String(row.full_name),
    systemRole: String(row.system_role || 'user'), status: String(row.status || 'active'),
    organizationId: String(row.organization_id), organizationName: String(row.organization_name),
    organizationRole: String(row.organization_role || 'member')
  } : null;
}

async function getRequestUser(req: any) {
  const token = getRequestCookie(req, AUTH_COOKIE);
  if (!token || token.length > 128) return null;
  const db = await getDatabase();
  const rows = await db`
    SELECT u.id
    FROM sf_sessions s
    JOIN sf_users u ON u.id = s.user_id
    WHERE s.token_hash = ${hashSessionToken(token)} AND s.expires_at > now() AND u.status = 'active'
    LIMIT 1
  ` as any[];
  return rows[0] ? getUserAccessById(db, String(rows[0].id)) : null;
}

async function createPersonalOrganization(db: DatabaseQuery, userId: string, fullName: string): Promise<string> {
  // A deterministic id makes first-workspace creation safe if two cold-start
  // requests initialize the same account at the same time.
  const organizationId = `personal-${userId}`;
  const organizationName = `${fullName.trim().slice(0, 72) || 'My'} Workspace`;
  const slug = `workspace-${createHash('sha256').update(userId).digest('hex').slice(0, 16)}`;
  await db`
    INSERT INTO sf_organizations (id, name, slug, created_by)
    VALUES (${organizationId}, ${organizationName}, ${slug}, ${userId})
    ON CONFLICT (id) DO NOTHING
  `;
  await db`
    INSERT INTO sf_org_members (id, organization_id, user_id, role, status)
    VALUES (${randomUUID()}, ${organizationId}, ${userId}, 'owner', 'active')
    ON CONFLICT (organization_id, user_id) DO NOTHING
  `;
  return organizationId;
}

async function migrateLegacyOwnershipIfNeeded(sql: DatabaseQuery): Promise<void> {
  const configuredAdminUserId = String(process.env.VELTRIX_SUPER_ADMIN_USER_ID || '').trim().slice(0, 80);
  // The database marker and advisory lock coordinate independent Vercel instances.
  // This local cache only avoids a database round-trip after the persistent check succeeds.
  if (legacyOwnershipMigrationComplete && legacyOwnershipMigrationAdminUserId === configuredAdminUserId) return;
  await sql`SELECT veltrix_apply_tenant_ownership_migration(${configuredAdminUserId || null})`;
  legacyOwnershipMigrationComplete = true;
  legacyOwnershipMigrationAdminUserId = configuredAdminUserId;
}

async function requireApiUser(req: any, res: any): Promise<any | null> {
  try {
    const user = await getRequestUser(req);
    if (!user) {
      res.status(401).json({ error: 'Sign in to access the VELTRIX workspace.', code: 'AUTH_REQUIRED' });
      return null;
    }
    if (user.status !== 'active') {
      res.status(403).json({ error: 'This account is suspended. Contact your workspace administrator.' });
      return null;
    }
    return user;
  } catch (error: any) {
    console.error('VELTRIX route authentication failed:', { message: error?.message, code: error?.code });
    res.status(error?.status || 500).json({ error: 'Could not verify workspace access.' });
    return null;
  }
}

export async function createApp() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '32kb' }));


  app.post('/api/auth/register', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!allowAuthAttempt(req, 'register', 5, 60 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many account-creation attempts. Please try again later.' });
    }
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim().slice(0, 100) : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 254) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const inviteToken = typeof req.body?.inviteToken === 'string' ? req.body.inviteToken.trim() : '';
    if (fullName.length < 2) return res.status(400).json({ error: 'Enter your full name.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (password.length < 10 || password.length > 128) return res.status(400).json({ error: 'Use a password between 10 and 128 characters.' });
    try {
      const db = await getDatabase();
      const userId = randomUUID();
      const passwordHash = await createPasswordHash(password);
      const rows = await db`
        INSERT INTO sf_users (id, email, full_name, password_hash)
        VALUES (${userId}, ${email}, ${fullName}, ${passwordHash})
        ON CONFLICT (email) DO NOTHING
        RETURNING id, email, full_name
      ` as any[];
      if (!rows.length) return res.status(409).json({ error: 'An account with this email already exists. Sign in instead.' });
      let organizationId = '';
      let organizationRole = 'owner';
      if (inviteToken) {
        const invitations = await db`
          SELECT id, organization_id, role FROM sf_invitations
          WHERE token_hash = ${hashSessionToken(inviteToken)} AND email = ${email}
            AND used_at IS NULL AND expires_at > now()
          LIMIT 1
        ` as any[];
        if (!invitations.length) {
          await db`DELETE FROM sf_users WHERE id = ${userId}`;
          return res.status(400).json({ error: 'This invitation is invalid, expired, or belongs to another email address.' });
        }
        organizationId = String(invitations[0].organization_id);
        organizationRole = String(invitations[0].role || 'member');
        await db`INSERT INTO sf_org_members (id, organization_id, user_id, role, status) VALUES (${randomUUID()}, ${organizationId}, ${userId}, ${organizationRole}, 'active')`;
        await db`UPDATE sf_invitations SET used_at = now() WHERE id = ${invitations[0].id}`;
      } else {
        organizationId = await createPersonalOrganization(db, userId, fullName);
      }
      await issueUserSession(db, userId, req, res);
      const accessUser = await getUserAccessById(db, userId);
      return res.status(201).json({ success: true, user: accessUser });
    } catch (error: any) {
      console.error('VELTRIX account registration failed:', { message: error?.message, code: error?.code });
      return res.status(error?.status || 500).json({ error: error?.status === 503 ? error.message : 'Account creation is temporarily unavailable. Please try again.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!allowAuthAttempt(req, 'login', 10, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many sign-in attempts. Please try again in 15 minutes.' });
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 254) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password || password.length > 128) return res.status(400).json({ error: 'Enter your email and password.' });
    try {
      const db = await getDatabase();
      const rows = await db`SELECT id, email, full_name, password_hash, status FROM sf_users WHERE email = ${email} LIMIT 1` as any[];
      const user = rows[0];
      const valid = user ? await verifyPassword(password, user.password_hash) : false;
      if (!valid) return res.status(401).json({ error: 'Email or password is incorrect.' });
      if (user.status !== 'active') return res.status(403).json({ error: 'This account is suspended. Contact your workspace administrator.' });
      await issueUserSession(db, user.id, req, res);
      const accessUser = await getUserAccessById(db, String(user.id));
      if (!accessUser) return res.status(403).json({ error: 'This account has no active workspace. Contact an administrator.' });
      return res.json({ success: true, user: accessUser });
    } catch (error: any) {
      console.error('VELTRIX sign-in failed:', { message: error?.message, code: error?.code });
      return res.status(error?.status || 500).json({ error: error?.status === 503 ? error.message : 'Sign-in is temporarily unavailable. Please try again.' });
    }
  });

  app.post('/api/auth/forgot-password', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!allowAuthAttempt(req, 'password-reset-request', 5, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many password-reset requests. Please try again in 15 minutes.' });
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 254) : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Enter the email address associated with your account.' });
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    const sender = process.env.VELTRIX_EMAIL_FROM || 'VELTRIX <onboarding@resend.dev>';
    if (!resendApiKey) {
      return res.status(503).json({ error: 'Password reset email is not configured yet. The administrator must add the email provider settings.' });
    }
    if (!allowAuthAttempt(req, 'password-reset-email:' + createHash('sha256').update(email).digest('hex'), 3, 60 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many requests for this email address. Please try again later.' });
    }

    try {
      const db = await getDatabase();
      await db`CREATE TABLE IF NOT EXISTS sf_password_reset_tokens (
        id text PRIMARY KEY,
        user_id text NOT NULL REFERENCES sf_users(id) ON DELETE CASCADE,
        token_hash text NOT NULL UNIQUE,
        expires_at timestamptz NOT NULL,
        used_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await db`CREATE INDEX IF NOT EXISTS sf_password_reset_user_idx ON sf_password_reset_tokens(user_id, created_at DESC)`;

      const users = await db`SELECT id FROM sf_users WHERE email = ${email} AND status = 'active' LIMIT 1` as any[];
      if (!users.length) {
        return res.json({ success: true, message: 'If an active account exists for that email, a password reset link will be sent shortly.' });
      }

      const userId = String(users[0].id);
      await db`DELETE FROM sf_password_reset_tokens WHERE user_id = ${userId}`;
      const token = randomBytes(32).toString('base64url');
      const tokenHash = hashSessionToken(token);
      const expiresAt = new Date(Date.now() + 20 * 60 * 1000);
      await db`
        INSERT INTO sf_password_reset_tokens (id, user_id, token_hash, expires_at)
        VALUES (${randomUUID()}, ${userId}, ${tokenHash}, ${expiresAt.toISOString()})
      `;

      const configuredBaseUrl = process.env.VELTRIX_APP_URL || 'https://veltrix-product.vercel.app';
      const appUrl = new URL(configuredBaseUrl);
      if (appUrl.protocol !== 'https:' && appUrl.hostname !== 'localhost') {
        throw new Error('VELTRIX_APP_URL must use HTTPS.');
      }
      const resetUrl = new URL('/', appUrl.origin);
      resetUrl.searchParams.set('reset', token);

      const emailResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          from: sender,
          to: [email],
          subject: 'Reset your VELTRIX password',
          html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#171717;line-height:1.6"><p style="font-size:12px;font-weight:700;letter-spacing:3px">VELTRIX</p><h1 style="font-size:26px">Reset your password</h1><p>We received a request to reset the password for your VELTRIX account.</p><p><a href="${resetUrl.toString()}" style="display:inline-block;padding:12px 18px;background:#111;color:#fff;text-decoration:none;border-radius:8px">Choose a new password</a></p><p>This link expires in 20 minutes and can only be used once. If you did not request this change, you can ignore this email.</p></div>`,
          text: `Reset your VELTRIX password: ${resetUrl.toString()}\\n\\nThis link expires in 20 minutes and can only be used once. If you did not request this change, ignore this email.`
        }),
        signal: AbortSignal.timeout(12000)
      });

      if (!emailResponse.ok) {
        await db`DELETE FROM sf_password_reset_tokens WHERE token_hash = ${tokenHash}`;
        console.error('VELTRIX password reset email provider returned an error:', { status: emailResponse.status });
        // Do not distinguish an unknown email from a real account whose delivery failed.
        return res.json({ success: true, message: 'If an active account exists for that email, a password reset link will be sent shortly.' });
      }

      return res.json({ success: true, message: 'If an active account exists for that email, a password reset link will be sent shortly.' });
    } catch (error: any) {
      console.error('VELTRIX password reset request failed:', { message: error?.message, code: error?.code });
      // Keep all syntactically valid reset requests on the same public response path.
      return res.json({ success: true, message: 'If an active account exists for that email, a password reset link will be sent shortly.' });
    }
  });

  app.post('/api/auth/reset-password', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!allowAuthAttempt(req, 'password-reset-complete', 8, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many password-reset attempts. Please try again later.' });
    }

    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return res.status(400).json({ error: 'This password reset link is invalid or expired. Request a new one.' });
    if (password.length < 10 || password.length > 128) return res.status(400).json({ error: 'Use a password between 10 and 128 characters.' });

    try {
      const db = await getDatabase();
      await db`CREATE TABLE IF NOT EXISTS sf_password_reset_tokens (
        id text PRIMARY KEY,
        user_id text NOT NULL REFERENCES sf_users(id) ON DELETE CASCADE,
        token_hash text NOT NULL UNIQUE,
        expires_at timestamptz NOT NULL,
        used_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      const passwordHash = await createPasswordHash(password);
      const rows = await db`
        WITH consumed AS (
          UPDATE sf_password_reset_tokens
          SET used_at = now()
          WHERE token_hash = ${hashSessionToken(token)}
            AND used_at IS NULL
            AND expires_at > now()
          RETURNING user_id
        )
        UPDATE sf_users
        SET password_hash = ${passwordHash}
        WHERE id IN (SELECT user_id FROM consumed)
          AND status = 'active'
        RETURNING id
      ` as any[];

      if (!rows.length) {
        return res.status(400).json({ error: 'This password reset link is invalid or expired. Request a new one.' });
      }

      const userId = String(rows[0].id);
      await db`DELETE FROM sf_sessions WHERE user_id = ${userId}`;
      await db`DELETE FROM sf_password_reset_tokens WHERE user_id = ${userId}`;
      return res.json({ success: true, message: 'Your password has been updated. Sign in with your new password.' });
    } catch (error: any) {
      console.error('VELTRIX password reset completion failed:', { message: error?.message, code: error?.code });
      return res.status(error?.status || 500).json({ error: 'Your password could not be updated. Please request a new reset link.' });
    }
  });

  app.get('/api/auth/session', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const user = await getRequestUser(req);
      return res.json({ authenticated: Boolean(user), user });
    } catch (error: any) {
      console.error('VELTRIX session check failed:', { message: error?.message, code: error?.code });
      return res.status(error?.status || 500).json({ authenticated: false, error: 'Could not verify your session.' });
    }
  });

  app.post('/api/auth/logout', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const token = getRequestCookie(req, AUTH_COOKIE);
    try {
      if (token && token.length <= 128) {
        const db = await getDatabase();
        await db`DELETE FROM sf_sessions WHERE token_hash = ${hashSessionToken(token)}`;
      }
    } catch (error: any) {
      console.error('VELTRIX sign-out cleanup failed:', { message: error?.message, code: error?.code });
    }
    clearSessionCookie(req, res);
    return res.json({ success: true });
  });


  app.post('/api/agent/live-research', async (req, res) => {
    const user = await requireApiUser(req, res);
    if (!user) return;
    const now = Date.now();
    const forwarded = req.headers['x-forwarded-for'];
    const clientAddress = String(Array.isArray(forwarded) ? forwarded[0] : forwarded || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    const entry = liveResearchRateLimits.get(clientAddress);
    if (entry && entry.resetAt > now && entry.count >= 8) {
      return res.status(429).json({ error: 'Research rate limit reached. Please retry in a few minutes.' });
    }
    if (!entry || entry.resetAt <= now) liveResearchRateLimits.set(clientAddress, { count: 1, resetAt: now + 10 * 60 * 1000 });
    else liveResearchRateLimits.set(clientAddress, { count: entry.count + 1, resetAt: entry.resetAt });
    res.setHeader('Cache-Control', 'no-store');
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl || rawUrl.length > 2048) return res.status(400).json({error:'Enter a valid public company URL (maximum 2,048 characters).'});
    let parsed: URL;
    try { parsed = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`); }
    catch { return res.status(400).json({error:'That URL is not valid. Try https://company.com.'}); }
    try {
      const page=await retrievePublicPage(parsed.toString());
      const extracted=extractPageText(page.html);
      if (extracted.text.length<120) return res.status(422).json({error:'The page did not contain enough readable text. Try a public About, Product or Pricing page.'});
      if (!process.env.GEMINI_API_KEY) return res.status(503).json({error:'The page was retrieved, but AI analysis is not configured. Add GEMINI_API_KEY to the server environment.'});
      const ai=getGeminiClient();
      const prompt=`Analyze this retrieved public company webpage using ONLY the supplied content. Do not invent company facts, funding, hiring trends, prices, customer names or market metrics. If unsupported, say so in risks/unknowns. Return valid JSON with keys company (string), summary (string), signals (string array), strengths (string array), risks (string array), evidence (string array). Evidence must identify specific statements in the page. URL: ${page.url}\nTitle: ${extracted.title}\nDescription: ${extracted.description}\nPage content: ${extracted.text}`;
      const generated = await generateResearchWithFallback(ai, prompt);
      const completion = generated.completion;
      const data=JSON.parse((completion.text||'').trim());
      const list=(v:unknown)=>Array.isArray(v)?v.filter((x):x is string=>typeof x==='string').slice(0,5):[];
      const report = {
        success: true,
        company: typeof data.company === 'string' ? data.company.slice(0, 160) : (extracted.title || parsed.hostname),
        url: page.url,
        title: extracted.title,
        description: extracted.description,
        summary: typeof data.summary === 'string' ? data.summary.slice(0, 1600) : 'No summary returned.',
        signals: list(data.signals),
        strengths: list(data.strengths),
        risks: list(data.risks),
        evidence: list(data.evidence),
        analyzedAt: new Date().toISOString(),
        source: 'Retrieved public webpage + Gemini',
        model: generated.model
      };
      let persistence: any = { persisted: false, persistenceMessage: 'Connect Neon Postgres to save this report and add the company to your workspace.' };
      if (databaseConnectionString()) {
        try {
          const db = await getDatabase();
          const companyWebsite = new URL(page.url).origin.toLowerCase();
          const competitorRows = (await db`
            INSERT INTO sf_competitors (id, organization_id, name, website, industry, profile)
            VALUES (${randomUUID()}, ${user.organizationId}, ${report.company}, ${companyWebsite}, '', ${JSON.stringify({ summary: report.summary, title: report.title, description: report.description })}::jsonb)
            ON CONFLICT (organization_id, website) DO UPDATE SET
              name = EXCLUDED.name,
              profile = sf_competitors.profile || EXCLUDED.profile,
              updated_at = now()
            RETURNING id
          `) as any[];
          const competitorId = competitorRows[0]?.id;
          const reportId = randomUUID();
          await db`
            INSERT INTO sf_research_reports
              (id, organization_id, competitor_id, company, url, title, description, summary, signals, strengths, risks, evidence, source, model, analyzed_at)
            VALUES (
              ${reportId}, ${user.organizationId}, ${competitorId || null}, ${report.company}, ${report.url},
              ${report.title}, ${report.description}, ${report.summary},
              ${JSON.stringify(report.signals)}::jsonb, ${JSON.stringify(report.strengths)}::jsonb,
              ${JSON.stringify(report.risks)}::jsonb, ${JSON.stringify(report.evidence)}::jsonb,
              ${report.source}, ${report.model}, ${report.analyzedAt}
            )
          `;
          persistence = { persisted: true, reportId, competitorId };
        } catch (persistenceError: any) {
          console.error('Research succeeded but persistence failed:', persistenceError);
          persistence = {
            persisted: false,
            persistenceMessage: persistenceError?.message || 'Research succeeded, but the database could not save this report.'
          };
        }
      }
      res.json({ ...report, ...persistence });
    } catch(error:any) {
      const normalize = (value:any, depth=0): string | null => {
        if (typeof value === 'string' && value.trim()) return value.trim();
        if (typeof value === 'number' || typeof value === 'boolean') return String(value);
        if (!value || typeof value !== 'object' || depth > 4) return null;
        for (const key of ['message','error_description','detail','details','reason','statusText','error']) {
          const result = normalize(value[key], depth + 1);
          if (result) return result;
        }
        const code = value.code ?? value.status ?? value.statusCode;
        const status = value.statusText;
        if (code !== undefined || status) return [code && `Code ${code}`, status].filter(Boolean).join(': ');
        return null;
      };
      const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      const message = timedOut
        ? 'The website took too long to respond. Please try again.'
        : normalize(error) || 'The research provider returned an unreadable error. Open the Vercel function logs for this request.';
      const code = typeof error?.code === 'string' || typeof error?.code === 'number' ? String(error.code) : undefined;
      const status = Number(error?.status || error?.statusCode || error?.response?.status) || undefined;
      console.error('Live research failed:', { name: error?.name, message, code, status });
      res.status(timedOut ? 504 : 502).json({ error: message, code, provider: 'public-page research / Gemini' });
    }
  });

  app.get('/api/status', async (req: any, res) => {
    const user = await getRequestUser(req);
    if (!user) return res.status(401).json({ error: 'Sign in to access workspace status.', code: 'AUTH_REQUIRED' });
    if (user.status !== 'active') return res.status(403).json({ error: 'This account is suspended.' });

    // Return feature availability only. Provider and deployment diagnostics stay Super Admin-only.
    const databaseConfigured = Boolean(databaseConnectionString());
    const aiAvailable = Boolean(process.env.GEMINI_API_KEY);
    const competitorResearchAvailable = Boolean(getBrightDataConfig().configured && aiAvailable);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      environment: 'workspace',
      dataSource: 'workspace',
      ai: { provider: 'Veltrix', configured: aiAvailable, model: 'Managed AI' },
      database: { configured: databaseConfigured, mode: databaseConfigured ? 'Persistent workspace storage' : 'Session-only storage' },
      authentication: { enabled: true },
      integrations: {
        brightData: { connected: competitorResearchAvailable },
        livePageResearch: { available: aiAvailable }
      }
    });
  });

  // All workspace APIs below this point require a valid server-side session.
  app.use('/api', async (req: any, res: any, next: any) => {
    try {
      const user = await getRequestUser(req);
      if (!user) {
        return res.status(401).json({ error: 'Sign in to access the VELTRIX workspace.', code: 'AUTH_REQUIRED' });
      }
      req.veltrixUser = user;
      return next();
    } catch (error: any) {
      console.error('VELTRIX API session guard failed:', { message: error?.message, code: error?.code });
      return res.status(error?.status || 500).json({ error: 'Could not verify workspace access.' });
    }
  });


  // Platform configuration is intentionally available only to the Super Admin.
  app.get('/api/admin/platform-status', async (req: any, res) => {
    if (req.veltrixUser.systemRole !== 'super_admin') return res.status(403).json({ error: 'Super Admin access required.' });
    const brightData = getBrightDataConfig();
    const databaseConfigured = Boolean(databaseConnectionString());
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      environment: process.env.VERCEL_ENV || (process.env.NODE_ENV === 'production' ? 'production' : 'development'),
      dataSource: 'sample portfolio + persisted live competitor scans',
      ai: { provider: 'Google Gemini', configured: Boolean(process.env.GEMINI_API_KEY), model: 'gemini-3.8-flash' },
      database: { configured: databaseConfigured, mode: databaseConfigured ? 'Neon Postgres' : 'session-only; Neon Postgres not connected' },
      authentication: { enabled: true, provider: 'VELTRIX secure email and password sessions' },
      integrations: {
        brightData: {
          connected: Boolean(brightData.configured),
          product: 'Fetch API',
          apiKeyConfigured: Boolean(brightData.apiKey),
          datasetIdConfigured: Boolean(brightData.datasetId)
        },
        livePageResearch: { available: Boolean(process.env.GEMINI_API_KEY) }
      }
    });
  });

  // Super-admin APIs. All authorization checks are performed on the server.
  app.get('/api/admin/overview', async (req: any, res) => {
    if (req.veltrixUser.systemRole !== 'super_admin') return res.status(403).json({ error: 'Super Admin access required.' });
    try {
      const db = await getDatabase();
      const [users, organizations, suspended] = await Promise.all([
        db`SELECT COUNT(*)::int AS count FROM sf_users`,
        db`SELECT COUNT(*)::int AS count FROM sf_organizations`,
        db`SELECT COUNT(*)::int AS count FROM sf_users WHERE status = 'suspended'`
      ]);
      res.setHeader('Cache-Control', 'no-store');
      res.json({ users: Number(users[0]?.count || 0), organizations: Number(organizations[0]?.count || 0), suspended: Number(suspended[0]?.count || 0) });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Unable to load admin overview.' });
    }
  });

  app.get('/api/admin/users', async (req: any, res) => {
    if (req.veltrixUser.systemRole !== 'super_admin') return res.status(403).json({ error: 'Super Admin access required.' });
    try {
      const db = await getDatabase();
      const rows = await db`
        SELECT u.id, u.email, u.full_name, u.system_role, u.status, u.created_at,
          o.name AS organization_name, m.role AS organization_role, m.organization_id,
          (SELECT COUNT(*)::int FROM sf_sessions s WHERE s.user_id = u.id AND s.expires_at > now()) AS active_sessions
        FROM sf_users u
        LEFT JOIN LATERAL (
          SELECT organization_id, role FROM sf_org_members
          WHERE user_id = u.id ORDER BY created_at ASC LIMIT 1
        ) m ON true
        LEFT JOIN sf_organizations o ON o.id = m.organization_id
        ORDER BY u.created_at DESC
        LIMIT 500
      ` as any[];
      res.setHeader('Cache-Control', 'no-store');
      res.json(rows.map(row => ({
        id: String(row.id), email: String(row.email), fullName: String(row.full_name),
        systemRole: String(row.system_role), status: String(row.status),
        organizationId: row.organization_id ? String(row.organization_id) : null,
        organizationName: row.organization_name ? String(row.organization_name) : 'No workspace',
        organizationRole: row.organization_role ? String(row.organization_role) : 'none',
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : '',
        activeSessions: Number(row.active_sessions || 0)
      })));
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Unable to load users.' });
    }
  });

  app.patch('/api/admin/users/:id', async (req: any, res) => {
    if (req.veltrixUser.systemRole !== 'super_admin') return res.status(403).json({ error: 'Super Admin access required.' });
    const id = String(req.params.id || '').slice(0, 80);
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim().slice(0, 100) : null;
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 254) : null;
    if (fullName !== null && fullName.length < 2) return res.status(400).json({ error: 'Name must contain at least two characters.' });
    if (email !== null && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (id === req.veltrixUser.id) return res.status(400).json({ error: 'You cannot edit your own Super Admin account from this screen.' });
    try {
      const db = await getDatabase();
      const rows = await db`
        UPDATE sf_users SET full_name = COALESCE(${fullName}, full_name), email = COALESCE(${email}, email)
        WHERE id = ${id} AND system_role <> 'super_admin'
        RETURNING id, email, full_name, system_role, status
      ` as any[];
      if (!rows.length) return res.status(404).json({ error: 'User not found.' });
      res.json({ success: true, user: rows[0] });
    } catch (error: any) {
      res.status(error?.code === '23505' ? 409 : 500).json({ error: error?.code === '23505' ? 'That email is already registered.' : 'Unable to update user.' });
    }
  });

  app.post('/api/admin/users/:id/:action(suspend|restore)', async (req: any, res) => {
    if (req.veltrixUser.systemRole !== 'super_admin') return res.status(403).json({ error: 'Super Admin access required.' });
    const id = String(req.params.id || '').slice(0, 80);
    if (id === req.veltrixUser.id) return res.status(400).json({ error: 'You cannot suspend your own administrator account.' });
    const status = req.params.action === 'suspend' ? 'suspended' : 'active';
    try {
      const db = await getDatabase();
      const rows = await db`UPDATE sf_users SET status = ${status} WHERE id = ${id} AND system_role <> 'super_admin' RETURNING id, status` as any[];
      if (!rows.length) return res.status(404).json({ error: 'User not found or protected administrator account.' });
      if (status === 'suspended') await db`DELETE FROM sf_sessions WHERE user_id = ${id}`;
      res.json({ success: true, id: rows[0].id, status: rows[0].status });
    } catch {
      res.status(500).json({ error: 'Unable to change account status.' });
    }
  });

  app.delete('/api/admin/users/:id', async (req: any, res) => {
    if (req.veltrixUser.systemRole !== 'super_admin') return res.status(403).json({ error: 'Super Admin access required.' });
    const id = String(req.params.id || '').slice(0, 80);
    if (id === req.veltrixUser.id) return res.status(400).json({ error: 'You cannot delete your own administrator account.' });
    try {
      const db = await getDatabase();
      const rows = await db`SELECT veltrix_delete_user(${id}) AS deleted` as any[];
      if (!rows[0]?.deleted) return res.status(404).json({ error: 'User not found or protected administrator account.' });
      res.json({ success: true, id });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Unable to delete user.' });
    }
  });

  app.get('/api/admin/organizations', async (req: any, res) => {
    if (req.veltrixUser.systemRole !== 'super_admin') return res.status(403).json({ error: 'Super Admin access required.' });
    try {
      const db = await getDatabase();
      const rows = await db`
        SELECT o.id, o.name, o.slug, o.created_at, COUNT(m.user_id)::int AS member_count
        FROM sf_organizations o LEFT JOIN sf_org_members m ON m.organization_id = o.id
        GROUP BY o.id ORDER BY o.created_at DESC LIMIT 300
      ` as any[];
      res.json(rows.map(row => ({ id: String(row.id), name: String(row.name), slug: String(row.slug), createdAt: new Date(row.created_at).toISOString(), memberCount: Number(row.member_count || 0) })));
    } catch {
      res.status(500).json({ error: 'Unable to load organizations.' });
    }
  });

  app.patch('/api/admin/organizations/:id', async (req: any, res) => {
    if (req.veltrixUser.systemRole !== 'super_admin') return res.status(403).json({ error: 'Super Admin access required.' });
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 100) : '';
    if (name.length < 2) return res.status(400).json({ error: 'Workspace name must contain at least two characters.' });
    try {
      const db = await getDatabase();
      const rows = await db`UPDATE sf_organizations SET name = ${name} WHERE id = ${String(req.params.id || '').slice(0, 80)} RETURNING id, name` as any[];
      if (!rows.length) return res.status(404).json({ error: 'Organization not found.' });
      res.json({ success: true, organization: rows[0] });
    } catch {
      res.status(500).json({ error: 'Unable to update workspace.' });
    }
  });

  // Organization team management for workspace owners and admins.
  app.get('/api/org/team', async (req: any, res) => {
    if (!['owner', 'admin'].includes(req.veltrixUser.organizationRole)) return res.status(403).json({ error: 'Workspace admin access required.' });
    try {
      const db = await getDatabase();
      const rows = await db`
        SELECT u.id, u.full_name, u.email, u.status, m.role, m.created_at
        FROM sf_org_members m JOIN sf_users u ON u.id = m.user_id
        WHERE m.organization_id = ${req.veltrixUser.organizationId}
        ORDER BY m.created_at ASC
      ` as any[];
      const invitations = await db`
        SELECT id, email, role, expires_at, created_at
        FROM sf_invitations
        WHERE organization_id = ${req.veltrixUser.organizationId} AND used_at IS NULL AND expires_at > now()
        ORDER BY created_at DESC LIMIT 100
      ` as any[];
      res.json({
        members: rows.map(row => ({ id: String(row.id), fullName: String(row.full_name), email: String(row.email), status: String(row.status), role: String(row.role), createdAt: new Date(row.created_at).toISOString() })),
        invitations: invitations.map(row => ({ id: String(row.id), email: String(row.email), role: String(row.role), expiresAt: new Date(row.expires_at).toISOString(), createdAt: new Date(row.created_at).toISOString() }))
      });
    } catch {
      res.status(500).json({ error: 'Unable to load workspace members.' });
    }
  });

  app.post('/api/org/invitations', async (req: any, res) => {
    if (!['owner', 'admin'].includes(req.veltrixUser.organizationRole)) return res.status(403).json({ error: 'Workspace admin access required.' });
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 254) : '';
    const role = req.body?.role === 'admin' && req.veltrixUser.organizationRole === 'owner' ? 'admin' : 'member';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    try {
      const db = await getDatabase();
      const rawToken = randomBytes(32).toString('base64url');
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await db`
        INSERT INTO sf_invitations (id, organization_id, email, role, token_hash, created_by, expires_at)
        VALUES (${randomUUID()}, ${req.veltrixUser.organizationId}, ${email}, ${role}, ${hashSessionToken(rawToken)}, ${req.veltrixUser.id}, ${expiresAt.toISOString()})
      `;
      const origin = typeof req.headers.origin === 'string' ? req.headers.origin : `https://${String(req.headers.host || 'veltrix-product.vercel.app')}`;
      const inviteUrl = new URL('/', origin);
      inviteUrl.searchParams.set('invite', rawToken);
      inviteUrl.hash = 'login';
      res.status(201).json({ success: true, inviteUrl: inviteUrl.toString(), expiresAt: expiresAt.toISOString() });
    } catch {
      res.status(500).json({ error: 'Unable to create invitation.' });
    }
  });

  app.post('/api/org/invitations/accept', async (req: any, res) => {
    const token = typeof req.body?.inviteToken === 'string' ? req.body.inviteToken.trim() : '';
    if (!token) return res.status(400).json({ error: 'Invitation token is required.' });
    try {
      const db = await getDatabase();
      const rows = await db`
        SELECT id, organization_id, role FROM sf_invitations
        WHERE token_hash = ${hashSessionToken(token)} AND email = ${req.veltrixUser.email}
          AND used_at IS NULL AND expires_at > now()
        LIMIT 1
      ` as any[];
      if (!rows.length) return res.status(400).json({ error: 'This invitation is invalid, expired, or belongs to another email address.' });
      await db`
        INSERT INTO sf_org_members (id, organization_id, user_id, role, status)
        VALUES (${randomUUID()}, ${rows[0].organization_id}, ${req.veltrixUser.id}, ${rows[0].role}, 'active')
        ON CONFLICT (organization_id, user_id) DO NOTHING
      `;
      await db`UPDATE sf_invitations SET used_at = now() WHERE id = ${rows[0].id}`;
      res.json({ success: true });
    } catch {
      res.status(500).json({ error: 'Unable to accept invitation.' });
    }
  });

  app.delete('/api/org/members/:id', async (req: any, res) => {
    if (!['owner', 'admin'].includes(req.veltrixUser.organizationRole)) return res.status(403).json({ error: 'Workspace admin access required.' });
    const targetUserId = String(req.params.id || '').slice(0, 80);
    if (targetUserId === req.veltrixUser.id) return res.status(400).json({ error: 'You cannot remove yourself from the workspace.' });
    try {
      const db = await getDatabase();
      const target = await db`SELECT id, role FROM sf_org_members WHERE organization_id = ${req.veltrixUser.organizationId} AND user_id = ${targetUserId} LIMIT 1` as any[];
      if (!target.length || target[0].role === 'owner' || (target[0].role === 'admin' && req.veltrixUser.organizationRole !== 'owner')) return res.status(404).json({ error: 'Member not found or protected workspace administrator.' });
      await db`DELETE FROM sf_org_members WHERE organization_id = ${req.veltrixUser.organizationId} AND user_id = ${targetUserId}`;
      res.json({ success: true, id: targetUserId });
    } catch {
      res.status(500).json({ error: 'Unable to remove workspace member.' });
    }
  });

  // API Route - Get all competitors
  app.get('/api/competitors', (req, res) => {
    res.json(competitors);
  });

  // API Route - Get buying signals
  app.get('/api/signals', (req, res) => {
    res.json(buyingSignals);
  });

  // API Route - Get battlecards
  app.get('/api/battlecards', (req, res) => {
    res.json(battleCards);
  });

  // API Route - Get intelligence scraper logs
  app.get('/api/intelligence', (req, res) => {
    res.json(intelligenceLogs);
  });

  // API Route - Get alerts
  app.get('/api/alerts', (req, res) => {
    res.json(alerts);
  });

  // Non-billable credential + dataset catalogue check. Does not start a scrape.
  app.get('/api/brightdata/validate', async (_req, res) => {
    const config = getBrightDataConfig();
    res.setHeader('Cache-Control', 'no-store');
    if (!config.apiKey || !config.datasetId) {
      return res.status(503).json({
        ok: false,
        error: 'Missing BRIGHT_DATA_API_KEY or BRIGHT_DATA_FETCH_DATASET_ID in this Preview environment.',
        apiKeyConfigured: Boolean(config.apiKey),
        datasetIdConfigured: Boolean(config.datasetId)
      });
    }
    try {
      const endpoint = new URL('https://api.brightdata.com/datasets/v3/scrapers');
      endpoint.searchParams.set('dataset_id', config.datasetId);
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: { Authorization: `Bearer ${config.apiKey}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(15000)
      });
      const raw = await response.text();
      let payload: any = null;
      try { payload = raw ? JSON.parse(raw) : null; } catch { /* keep response details sanitized */ }
      const records = Array.isArray(payload) ? payload : Array.isArray(payload?.scrapers) ? payload.scrapers : [];
      const match = records.find((item: any) => item?.dataset_id === config.datasetId || item?.id === config.datasetId);
      const detail = typeof payload?.error === 'string'
        ? payload.error
        : typeof payload?.message === 'string' ? payload.message : '';
      res.status(200).json({
        ok: response.ok && Boolean(match),
        providerStatus: response.status,
        datasetIdConfigured: true,
        apiKeyConfigured: true,
        datasetFound: response.ok && Boolean(match),
        datasetName: typeof match?.name === 'string' ? match.name : typeof match?.title === 'string' ? match.title : null,
        providerMessage: detail || (response.ok ? (match ? 'Dataset ID is present in the Bright Data scraper catalogue.' : 'Bright Data accepted the catalogue request but returned no matching dataset.') : 'Bright Data rejected the catalogue lookup. Verify the API key and dataset ID.')
      });
    } catch (error: any) {
      console.error('Bright Data dataset validation failed:', { message: error?.message, code: error?.code });
      res.status(502).json({ ok: false, error: error?.message || 'Could not reach the Bright Data catalogue.' });
    }
  });

  // Bright Data Fetch API uses a dataset ID; no Web Unlocker zone is needed.
  app.get('/api/brightdata', (_req, res) => {
    const config = getBrightDataConfig();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      provider: 'Bright Data',
      product: 'Fetch API',
      connected: config.configured,
      configured: config.configured,
      status: config.configured ? 'connected' : 'not_connected',
      apiKeyConfigured: Boolean(config.apiKey),
      datasetIdConfigured: Boolean(config.datasetId)
    });
  });

  app.post('/api/brightdata/research', async (req, res) => {
    const user = await requireApiUser(req, res);
    if (!user) return;
    const now = Date.now();
    const forwarded = req.headers['x-forwarded-for'];
    const clientAddress = String(Array.isArray(forwarded) ? forwarded[0] : forwarded || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    const entry = brightDataRateLimits.get(clientAddress);
    if (entry && entry.resetAt > now && entry.count >= 2) {
      return res.status(429).json({ error: 'Deep scan limit reached. Please retry in a few minutes.' });
    }
    if (!entry || entry.resetAt <= now) brightDataRateLimits.set(clientAddress, { count: 1, resetAt: now + 10 * 60 * 1000 });
    else brightDataRateLimits.set(clientAddress, { count: entry.count + 1, resetAt: entry.resetAt });
    res.setHeader('Cache-Control', 'no-store');

    const name = typeof req.body?.company === 'string' ? req.body.company.trim().slice(0, 160) : '';
    if (!name) return res.status(400).json({ error: 'Company name is required.' });
    let website: string;
    try { website = normalizeCompanyWebsite(req.body?.url); }
    catch (error: any) { return res.status(error?.status || 400).json({ error: error?.message || 'Enter a valid company website.' }); }

    const config = getBrightDataConfig();
    if (!config.configured || !config.apiKey || !config.datasetId) {
      return res.status(503).json({
        error: 'Bright Data Fetch API is not configured. Add BRIGHT_DATA_API_KEY and BRIGHT_DATA_FETCH_DATASET_ID to the Vercel Preview environment.',
        missing: [!config.apiKey ? 'BRIGHT_DATA_API_KEY' : null, !config.datasetId ? 'BRIGHT_DATA_FETCH_DATASET_ID' : null].filter(Boolean)
      });
    }
    if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'Add GEMINI_API_KEY to Preview to synthesize the collected competitor pages.' });

    try {
      const origin = new URL(website);
      await assertPublicTarget(origin);
      const targets = [
        { kind: 'Homepage', url: new URL('/', origin).toString() },
        { kind: 'Pricing', url: new URL('/pricing', origin).toString() },
        { kind: 'Features', url: new URL('/features', origin).toString() },
        { kind: 'About', url: new URL('/about', origin).toString() }
      ];

      const records = await fetchBrightDataRecords([targets[0].url], config.apiKey, config.datasetId);
      const retrieved = targets.slice(0, records.length).map((target, index) => {
        const record = records.find((candidate: any) => {
          const recordUrl = candidate?.url || candidate?.final_url || candidate?.input?.url;
          return typeof recordUrl === 'string' && recordUrl.replace(/\/$/, '') === target.url.replace(/\/$/, '');
        }) || records[index];
        if (!record || record?.error || record?.error_message) {
          return {
            ...target,
            title: '',
            description: '',
            text: '',
            ok: false as const,
            error: String(record?.error || record?.error_message || 'No record returned for this page.')
          };
        }
        const extracted = parseBrightDataRecord(record);
        if (extracted.text.length < 100) {
          return { ...target, ...extracted, ok: false as const, error: 'Page contained too little readable text.' };
        }
        return { ...target, ...extracted, ok: true as const };
      });

      const pages = retrieved.filter(page => page.ok);
      if (!pages.length) return res.status(502).json({
        error: 'Bright Data Fetch API returned no readable pages. Check your API key, Collect by URL dataset ID and company domain.',
        failedPages: retrieved.map(page => ({ url: page.url, error: 'error' in page ? page.error : undefined }))
      });

      const ai = getGeminiClient();
      const pageContext = pages.map(page => `SOURCE: ${page.kind}\nURL: ${page.url}\nTITLE: ${page.title}\nDESCRIPTION: ${page.description}\nCONTENT: ${page.text}`).join('\n\n---\n\n').slice(0, 30000);
      const prompt = `You are analyzing public competitor website pages retrieved with Bright Data Fetch API. Use ONLY the supplied page content. Do not invent prices, plan names, feature launches, dates, customer metrics or financial facts. Treat missing details as unknown. Return JSON with keys: summary (string), positioning (string), pricing (string array of exact plan/price statements or empty), features (string array of named capabilities or empty), signals (string array of observable commercial/product signals), evidence (string array of short direct facts grounded in supplied pages). Do not claim that an item is new or changed; change detection is handled by comparison to the previous saved scan. Company: ${name}\nWebsite: ${website}\n\n${pageContext}`;
      const generated = await generateResearchWithFallback(ai, prompt);
      const parsed = JSON.parse((generated.completion.text || '').trim());
      const list = (value: unknown) => Array.isArray(value)
        ? value.filter((item): item is string => typeof item === 'string').map(item => item.trim()).filter(Boolean).slice(0, 12)
        : [];
      const snapshot = {
        sourceKinds: pages.map(page => page.kind).sort(),
        positioning: typeof parsed.positioning === 'string' ? parsed.positioning.slice(0, 1200) : '',
        pricing: list(parsed.pricing),
        features: list(parsed.features),
        signals: list(parsed.signals),
        evidence: list(parsed.evidence)
      };
      const db = await getDatabase();
      const competitorRows = (await db`
        INSERT INTO sf_competitors (id, organization_id, name, website, industry, profile)
        VALUES (${randomUUID()}, ${user.organizationId}, ${name}, ${website}, '', ${JSON.stringify({ positioning: snapshot.positioning })}::jsonb)
        ON CONFLICT (organization_id, website) DO UPDATE SET
          name = EXCLUDED.name,
          profile = sf_competitors.profile || EXCLUDED.profile,
          updated_at = now()
        RETURNING id
      `) as any[];
      const competitorId = competitorRows[0]?.id;
      if (!competitorId) throw new Error('Could not create or load the saved competitor record.');
      const previousRows = (await db`
        SELECT snapshot FROM sf_competitor_snapshots
        WHERE competitor_id = ${competitorId} AND organization_id = ${user.organizationId}
        ORDER BY analyzed_at DESC
        LIMIT 1
      `) as any[];
      const previousSnapshot = previousRows[0]?.snapshot || null;
      const changes = compareSnapshotValues(previousSnapshot, snapshot);
      const snapshotHash = createHash('sha256').update(JSON.stringify(snapshot)).digest('hex');
      const snapshotId = randomUUID();
      const sourcePages = pages.map(page => ({ kind: page.kind, url: page.url, title: page.title }));
      await db`
        INSERT INTO sf_competitor_snapshots
          (id, organization_id, competitor_id, company, website, summary, snapshot, changes, source_pages, snapshot_hash, analyzed_at)
        VALUES (
          ${snapshotId}, ${user.organizationId}, ${competitorId}, ${name}, ${website},
          ${typeof parsed.summary === 'string' ? parsed.summary.slice(0, 1800) : 'Multi-page competitor scan completed.'},
          ${JSON.stringify(snapshot)}::jsonb, ${JSON.stringify(changes)}::jsonb,
          ${JSON.stringify(sourcePages)}::jsonb, ${snapshotHash}, now()
        )
      `;
      const report = {
        success: true,
        id: snapshotId,
        snapshotId,
        competitorId,
        company: name,
        website,
        summary: typeof parsed.summary === 'string' ? parsed.summary.slice(0, 1800) : 'Multi-page competitor scan completed.',
        ...snapshot,
        changes,
        sources: sourcePages,
        pagesScanned: pages.length,
        attemptedPages: 1,
        analyzedAt: new Date().toISOString(),
        model: generated.model,
        provider: 'Bright Data Fetch API + Google Gemini',
        persisted: true
      };
      res.status(201).json(report);
    } catch (error: any) {
      const message = typeof error?.message === 'string' ? error.message : 'Competitor intelligence scan failed.';
      console.error('Bright Data Fetch API competitor scan failed:', { message, code: error?.code, status: error?.status });
      res.status(error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 504 : error?.status || 502).json({ error: message });
    }
  });

  app.get('/api/competitor-scans', async (req: any, res) => {
    try {
      const db = await getDatabase();
      const rows = (await db`
        SELECT id, competitor_id, company, website, summary, snapshot, changes, source_pages, analyzed_at
        FROM sf_competitor_snapshots
        WHERE organization_id = ${req.veltrixUser.organizationId}
        ORDER BY analyzed_at DESC
        LIMIT 100
      `) as any[];
      res.setHeader('Cache-Control', 'no-store');
      res.json(rows.map(row => ({
        id: row.id,
        competitorId: row.competitor_id,
        company: row.company,
        website: row.website,
        summary: row.summary,
        ...(row.snapshot || {}),
        changes: row.changes || {},
        sources: Array.isArray(row.source_pages) ? row.source_pages : [],
        pagesScanned: Array.isArray(row.source_pages) ? row.source_pages.length : 0,
        analyzedAt: row.analyzed_at ? new Date(row.analyzed_at).toISOString() : ''
      })));
    } catch (error: any) {
      res.status(error?.status || 500).json({ error: error?.message || 'Unable to load competitor scans.' });
    }
  });

  app.get('/api/analytics', (_req, res) => {
    const overallConfidence = buyingSignals.length ? Math.round(buyingSignals.reduce((sum, signal) => sum + signal.confidenceScore, 0) / buyingSignals.length) : 0;
    const overallUrgency = buyingSignals.length ? Math.round(buyingSignals.reduce((sum, signal) => sum + signal.urgencyScore, 0) / buyingSignals.length) : 0;
    const totalPipeline = buyingSignals.reduce((sum, signal) => sum + signal.opportunityValue, 0);
    res.json({
      source: 'sample',
      overallConfidence,
      overallUrgency,
      totalPipeline,
      targetCount: competitors.length,
      sentimentStats: competitors.map(company => ({ name: company.name, score: company.sentimentScore })),
      trendTimeline: []
    });
  });


  // Persistent workspace: saved competitors and source-backed research history.
  app.get('/api/saved-competitors', async (req: any, res) => {
    try {
      const db = await getDatabase();
      const rows = (await db`
        SELECT c.id, c.name, c.website, c.industry, c.notes, c.created_at, c.updated_at,
          (SELECT COUNT(*)::int FROM sf_research_reports r WHERE r.competitor_id = c.id AND r.organization_id = ${req.veltrixUser.organizationId}) AS report_count
        FROM sf_competitors c
        WHERE c.organization_id = ${req.veltrixUser.organizationId}
        ORDER BY c.updated_at DESC
        LIMIT 200
      `) as any[];
      res.setHeader('Cache-Control', 'no-store');
      res.json(rows.map(toSavedCompetitor));
    } catch (error: any) {
      res.status(error?.status || 500).json({ error: error?.message || 'Unable to load saved competitors.' });
    }
  });

  app.post('/api/saved-competitors', async (req: any, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 160) : '';
      if (!name) return res.status(400).json({ error: 'Company name is required.' });
      const website = normalizeCompanyWebsite(req.body?.website);
      const industry = typeof req.body?.industry === 'string' ? req.body.industry.trim().slice(0, 160) : '';
      const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 4000) : '';
      const db = await getDatabase();
      const rows = (await db`
        INSERT INTO sf_competitors (id, organization_id, name, website, industry, notes)
        VALUES (${randomUUID()}, ${req.veltrixUser.organizationId}, ${name}, ${website}, ${industry}, ${notes})
        ON CONFLICT (organization_id, website) DO UPDATE SET
          name = EXCLUDED.name,
          industry = EXCLUDED.industry,
          notes = EXCLUDED.notes,
          updated_at = now()
        RETURNING id, name, website, industry, notes, created_at, updated_at
      `) as any[];
      res.status(201).json(toSavedCompetitor(rows[0]));
    } catch (error: any) {
      res.status(error?.status || 500).json({ error: error?.message || 'Unable to save competitor.' });
    }
  });

  app.patch('/api/saved-competitors/:id', async (req: any, res) => {
    try {
      const id = String(req.params.id || '').slice(0, 80);
      const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 160) : null;
      const website = typeof req.body?.website === 'string' ? normalizeCompanyWebsite(req.body.website) : null;
      const industry = typeof req.body?.industry === 'string' ? req.body.industry.trim().slice(0, 160) : null;
      const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 4000) : null;
      if (name !== null && !name) return res.status(400).json({ error: 'Company name cannot be empty.' });
      const db = await getDatabase();
      const rows = (await db`
        UPDATE sf_competitors SET
          name = COALESCE(${name}, name),
          website = COALESCE(${website}, website),
          industry = COALESCE(${industry}, industry),
          notes = COALESCE(${notes}, notes),
          updated_at = now()
        WHERE id = ${id} AND organization_id = ${req.veltrixUser.organizationId}
        RETURNING id, name, website, industry, notes, created_at, updated_at
      `) as any[];
      if (!rows.length) return res.status(404).json({ error: 'Saved competitor not found.' });
      res.json(toSavedCompetitor(rows[0]));
    } catch (error: any) {
      res.status(error?.status || 500).json({ error: error?.message || 'Unable to update competitor.' });
    }
  });

  app.delete('/api/saved-competitors/:id', async (req: any, res) => {
    try {
      const db = await getDatabase();
      const rows = (await db`DELETE FROM sf_competitors WHERE id = ${String(req.params.id || '').slice(0, 80)} AND organization_id = ${req.veltrixUser.organizationId} RETURNING id`) as any[];
      if (!rows.length) return res.status(404).json({ error: 'Saved competitor not found.' });
      res.json({ success: true, id: rows[0].id });
    } catch (error: any) {
      res.status(error?.status || 500).json({ error: error?.message || 'Unable to delete competitor.' });
    }
  });

  app.get('/api/research-reports', async (req: any, res) => {
    try {
      const db = await getDatabase();
      const rows = (await db`
        SELECT id, competitor_id, company, url, title, description, summary,
          signals, strengths, risks, evidence, source, model, analyzed_at
        FROM sf_research_reports
        WHERE organization_id = ${req.veltrixUser.organizationId}
        ORDER BY analyzed_at DESC
        LIMIT 100
      `) as any[];
      res.setHeader('Cache-Control', 'no-store');
      res.json(rows.map(toResearchReport));
    } catch (error: any) {
      res.status(error?.status || 500).json({ error: error?.message || 'Unable to load research history.' });
    }
  });

  app.delete('/api/research-reports/:id', async (req: any, res) => {
    try {
      const db = await getDatabase();
      const rows = (await db`DELETE FROM sf_research_reports WHERE id = ${String(req.params.id || '').slice(0, 80)} AND organization_id = ${req.veltrixUser.organizationId} RETURNING id`) as any[];
      if (!rows.length) return res.status(404).json({ error: 'Research report not found.' });
      res.json({ success: true, id: rows[0].id });
    } catch (error: any) {
      res.status(error?.status || 500).json({ error: error?.message || 'Unable to delete research report.' });
    }
  });

  app.post('/api/agent/research', (_req, res) => {
    res.status(410).json({ error: 'This unsourced research route has been retired. Use /api/agent/live-research with a public company URL.' });
  });

  // Real-time event delivery is not connected in this preview.
  app.get('/api/stream', (_req, res) => {
    res.status(501).json({ error: 'Real-time event streaming is not configured. Activity records in this preview are sample data.' });
  });

  // Vite development middleware setup (Vite routes must come after API routes)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  return app;
}

if (process.env.VERCEL !== '1') {
  createApp().then(app => {
    app.listen(3000, '0.0.0.0', () => {
      console.log('SignalForge AI Server listening at http://localhost:3000');
    });
  }).catch(error => {
    console.error('Failed to start SignalForge AI:', error);
    process.exit(1);
  });
}
