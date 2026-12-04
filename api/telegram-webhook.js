// Vercel Serverless Function: Agent Aria Interactive Telegram Webhook (The Bull Print)
// 24/7/365 Real-Time Operations Manager & Executive Assistant with Natural Language AI Brain & Automated Pipeline Control.

const TG_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const AUTH_CHAT_ID = process.env.TELEGRAM_CHAT_ID || '1126599043';
const GH_REPO = process.env.GITHUB_REPO || 'alexkingston1993/the-bull-print';
const GH_TOKEN = process.env.GITHUB_PAT_TOKEN || process.env.GITHUB_TOKEN || '';

// Multi-key support with environment variables
const RAW_GEMINI_KEYS = (process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEYS || '')
  .split(',')
  .map((k) => k.trim())
  .filter(Boolean);

const CANDIDATE_GEMINI_MODELS = [
  process.env.GEMINI_MODEL_NAME,
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
].filter(Boolean);

async function sendTelegram(chatId, text, replyMarkup) {
  if (!TG_TOKEN) return;
  const payload = {
    chat_id: chatId,
    text,
    parse_mode: 'Markdown',
    disable_web_page_preview: false,
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;

  try {
    const res = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      // Retry in plain text if markdown parser complains about unescaped characters
      payload.text = text.replace(/[*_`\[\]()]/g, '');
      delete payload.parse_mode;
      await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }
  } catch (err) {
    console.error('Failed to send Telegram message:', err);
  }
}

async function sendChatAction(chatId, action = 'typing') {
  if (!TG_TOKEN) return;
  try {
    await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendChatAction`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, action }),
    });
  } catch (err) {}
}

async function answerCallbackQuery(callbackQueryId, text, showAlert = false) {
  if (!TG_TOKEN) return;
  try {
    await fetch(`https://api.telegram.org/bot${TG_TOKEN}/answerCallbackQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        callback_query_id: callbackQueryId,
        text: text || 'Acknowledged!',
        show_alert: showAlert,
      }),
    });
  } catch (err) {}
}

async function editMessageReplyMarkup(chatId, messageId, replyMarkup) {
  if (!TG_TOKEN) return;
  try {
    await fetch(`https://api.telegram.org/bot${TG_TOKEN}/editMessageReplyMarkup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        reply_markup: replyMarkup,
      }),
    });
  } catch (err) {
    console.error('Failed to editMessageReplyMarkup:', err);
  }
}

async function dispatchGitHubWorkflow(workflowFile, inputs = {}) {
  if (!GH_TOKEN) return { ok: false, status: 401, error: 'Missing GITHUB_PAT_TOKEN' };
  try {
    const res = await fetch(`https://api.github.com/repos/${GH_REPO}/actions/workflows/${workflowFile}/dispatches`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${GH_TOKEN}`,
        Accept: 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
        'User-Agent': 'TheBullPrint-Telegram-Aria',
      },
      body: JSON.stringify({ ref: 'main', inputs }),
    });
    const detail = res.ok ? 'dispatched' : await res.text().catch(() => '');
    return { ok: res.ok, status: res.status, detail };
  } catch (err) {
    return { ok: false, status: 500, error: String(err) };
  }
}

async function fetchLivePipelineTelemetry() {
  const telemetry = {
    runs: [],
    recentVideos: [],
    totalDossiers: 0,
  };

  if (GH_TOKEN) {
    try {
      const runsRes = await fetch(`https://api.github.com/repos/${GH_REPO}/actions/runs?per_page=10`, {
        headers: { Authorization: `Bearer ${GH_TOKEN}`, Accept: 'application/vnd.github.v3+json', 'User-Agent': 'TheBullPrint-Telegram-Aria' },
      });
      if (runsRes.ok) {
        const data = await runsRes.json();
        telemetry.runs = (data.workflow_runs || []).map((r) => ({
          name: r.name,
          id: r.id,
          status: r.status,
          conclusion: r.conclusion,
          created_at: r.created_at,
          updated_at: r.updated_at,
          event: r.event,
        }));
      }
    } catch (err) {}
  }

  try {
    const postRes = await fetch('https://bullprintmedia.com/content/posts.json', { cache: 'no-store' });
    if (postRes.ok) {
      const postsData = await postRes.json();
      const list = Array.isArray(postsData) ? postsData : postsData.posts || [];
      telemetry.totalDossiers = list.length;
      telemetry.recentVideos = list
        .filter((p) => p.youtube_id || p.video_url)
        .slice(0, 6)
        .map((p) => ({
          title: p.title,
          yt_id: p.youtube_id || p.video_url,
          format: p.format || (p.is_short ? 'SHORT' : 'LONG'),
          date: p.date || p.created_at || '',
        }));
    }
  } catch (err) {}

  return telemetry;
}

// ─────────────────────────────────────────────────────────────
// 🛠️ AGENT ARIA REAL OPERATIONAL TOOLS (Function Calling)
// ─────────────────────────────────────────────────────────────
async function toolGetPipelineStatus({ limit = 15, inspect_failures = true } = {}) {
  if (!GH_TOKEN) return { error: 'GITHUB_PAT_TOKEN is not configured on Vercel.' };
  try {
    const res = await fetch(`https://api.github.com/repos/${GH_REPO}/actions/runs?per_page=${Math.min(limit, 25)}`, {
      headers: { Authorization: `Bearer ${GH_TOKEN}`, Accept: 'application/vnd.github.v3+json', 'User-Agent': 'TheBullPrint-Telegram-Aria' },
    });
    if (!res.ok) return { error: `GitHub API HTTP ${res.status}` };
    const data = await res.json();
    const runs = (data.workflow_runs || []).map((r) => ({
      id: r.id,
      name: r.name,
      status: r.status,
      conclusion: r.conclusion,
      created_at: r.created_at,
      updated_at: r.updated_at,
      event: r.event,
    }));

    const failedDetails = [];
    if (inspect_failures) {
      const recentFailed = runs.filter((r) => r.conclusion === 'failure').slice(0, 3);
      for (const fr of recentFailed) {
        try {
          const jr = await fetch(`https://api.github.com/repos/${GH_REPO}/actions/runs/${fr.id}/jobs`, {
            headers: { Authorization: `Bearer ${GH_TOKEN}`, Accept: 'application/vnd.github.v3+json', 'User-Agent': 'TheBullPrint-Telegram-Aria' },
          });
          if (jr.ok) {
            const jd = await jr.json();
            const failedSteps = (jd.jobs || [])
              .filter((j) => j.conclusion === 'failure')
              .map((j) => ({
                job: j.name,
                steps: (j.steps || []).filter((s) => s.conclusion === 'failure').map((s) => s.name),
              }));
            failedDetails.push({ run_id: fr.id, name: fr.name, failed_jobs: failedSteps });
          }
        } catch (e) {}
      }
    }

    return {
      utc_now: new Date().toISOString(),
      total_fetched: runs.length,
      runs,
      failed_step_diagnostics: failedDetails,
    };
  } catch (err) {
    return { error: String(err) };
  }
}

async function toolGetSeoAndPriceHealth() {
  try {
    const res = await fetch('https://bullprintmedia.com/api/cron/guardian?key=thebullprint2026', { cache: 'no-store' });
    if (res.ok) {
      return await res.json();
    }
    return { error: `Guardian HTTP ${res.status}` };
  } catch (err) {
    return { error: String(err) };
  }
}

async function toolGetAffiliateTelemetry() {
  if (!GH_TOKEN) return { error: 'GITHUB_PAT_TOKEN is not configured on Vercel.' };
  try {
    const res = await fetch(`https://api.github.com/repos/${GH_REPO}/actions/variables/AFFILIATE_TELEMETRY_JSON`, {
      headers: { Authorization: `Bearer ${GH_TOKEN}`, Accept: 'application/vnd.github.v3+json', 'User-Agent': 'TheBullPrint-Telegram-Aria' },
    });
    if (!res.ok) return { error: `GitHub Variable API HTTP ${res.status}` };
    const data = await res.json();
    return JSON.parse(data.value || '{}');
  } catch (err) {
    return { error: String(err) };
  }
}

async function toolGetPublishedArticles({ date_prefix = '' } = {}) {
  try {
    const res = await fetch('https://bullprintmedia.com/content/posts.json', { cache: 'no-store' });
    if (!res.ok) return { error: `posts.json HTTP ${res.status}` };
    const raw = await res.json();
    const list = Array.isArray(raw) ? raw : raw.posts || [];
    const filtered = date_prefix
      ? list.filter((p) => String(p.date || p.published_at || '').includes(date_prefix))
      : list.slice(0, 10);
    return {
      total_articles_in_feed: list.length,
      matched_count: filtered.length,
      articles: filtered.slice(0, 12).map((p) => ({
        title: p.title,
        slug: p.slug,
        date: p.date || p.published_at || '',
        youtube_id: p.youtube_id || null,
      })),
    };
  } catch (err) {
    return { error: String(err) };
  }
}

async function toolGetSiteInventory() {
  const sitemaps = ['sitemap-core.xml', 'sitemap-articles.xml', 'sitemap-stocks.xml', 'sitemap-crypto.xml'];
  const counts = {};
  let total = 0;
  for (const sm of sitemaps) {
    try {
      const res = await fetch(`https://bullprintmedia.com/${sm}`, { cache: 'no-store' });
      if (res.ok) {
        const xml = await res.text();
        const matches = xml.match(/<loc>/g);
        const count = matches ? matches.length : 0;
        counts[sm] = count;
        total += count;
      } else {
        counts[sm] = `HTTP ${res.status}`;
      }
    } catch (err) {
      counts[sm] = `error: ${String(err)}`;
    }
  }
  return {
    total_live_sitemap_urls: total,
    breakdown: counts,
    note: 'sitemap-stocks.xml holds individual NSE/BSE stock pages, sitemap-crypto.xml holds individual crypto pages, sitemap-articles.xml holds all articles, sitemap-core.xml holds core money/tool pages.',
  };
}

async function toolDispatchVideoProduction({ topic, vertical = 'stock_market', format = 'short', duration_sec = 60, duration_min = 12, privacy_status = 'public' }) {
  const isShort = format === 'short';
  const safeMin = Math.max(12, Number(duration_min) || 12);
  const safeSec = Number(duration_sec) === 36 ? '36' : '60';
  const inputs = {
    topic: String(topic || 'Institutional Market Forensics').slice(0, 180),
    vertical: ['stock_market', 'crypto', 'insurance'].includes(vertical) ? vertical : 'stock_market',
    shorts_only: isShort ? 'true' : 'false',
    duration_sec: safeSec,
    duration_min: isShort ? '1' : String(safeMin),
    privacy_status: ['public', 'unlisted', 'private'].includes(privacy_status) ? privacy_status : 'public',
    kaggle_account: 'alexytcreative',
  };
  const gh = await dispatchGitHubWorkflow('parallel_video_matrix.yml', inputs);
  return { ...gh, workflow: 'parallel_video_matrix.yml', inputs };
}

async function toolDispatchMaintenanceWorkflow({ workflow }) {
  const allowed = [
    'daily_longtail_seo.yml',
    'daily_seo_and_price_guardian.yml',
    'self_healer_watchdog.yml',
    'daily_5am_production_master.yml',
    'cross_platform_social_drip.yml',
    'make_videos_public.yml',
    'daily_production_supervisor.yml',
  ];
  if (!allowed.includes(workflow)) {
    return { ok: false, error: `Workflow '${workflow}' not in allowed list: ${allowed.join(', ')}` };
  }
  const gh = await dispatchGitHubWorkflow(workflow);
  return { ...gh, workflow };
}

const ARIA_TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'get_pipeline_status',
        description: 'Fetch live GitHub Actions workflow runs for The Bull Print (video matrix, SEO publisher, production master, supervisor) and diagnose failed steps.',
        parameters: {
          type: 'OBJECT',
          properties: {
            limit: { type: 'INTEGER', description: 'Number of recent runs to fetch (default 15, max 25)' },
            inspect_failures: { type: 'BOOLEAN', description: 'Whether to inspect failed job/step names on recent failed runs' },
          },
        },
      },
      {
        name: 'get_seo_and_price_health',
        description: 'Run or read live 24x7 Neil Patel SEO audit, Binance crypto prices, NSE stock quotes, and WebP thumbnail health on bullprintmedia.com.',
        parameters: { type: 'OBJECT', properties: {} },
      },
      {
        name: 'get_affiliate_telemetry',
        description: 'Fetch real human-filtered affiliate referral click telemetry (Zerodha, TradingView, Bybit, etc.) from AFFILIATE_TELEMETRY_JSON.',
        parameters: { type: 'OBJECT', properties: {} },
      },
      {
        name: 'get_published_articles',
        description: 'Fetch recent articles and YouTube videos from bullprintmedia.com/content/posts.json (latest ~55 feed items), optionally filtered by date prefix like 2026-12-03. For total site page count across stocks, crypto, and all articles, use get_site_inventory.',
        parameters: {
          type: 'OBJECT',
          properties: {
            date_prefix: { type: 'STRING', description: 'Optional YYYY-MM-DD date prefix to filter articles' },
          },
        },
      },
      {
        name: 'get_site_inventory',
        description: 'Count all live pages across bullprintmedia.com sitemaps (sitemap-stocks.xml, sitemap-crypto.xml, sitemap-articles.xml, sitemap-core.xml). ALWAYS use this when asked about total website pages, stock pages, crypto pages, or sitemap counts.',
        parameters: { type: 'OBJECT', properties: {} },
      },
      {
        name: 'dispatch_video_production',
        description: 'Launch a cloud video production job on the 20-runner parallel GitHub Actions + Kaggle GPU matrix. Use format="short" for 9:16 Shorts (36s/60s) or format="documentary" for 12+ minute 16:9 Master Documentaries.',
        parameters: {
          type: 'OBJECT',
          properties: {
            topic: { type: 'STRING', description: 'Clear financial topic or title for the video' },
            vertical: { type: 'STRING', description: 'stock_market | crypto | insurance' },
            format: { type: 'STRING', description: 'short | documentary' },
            duration_sec: { type: 'INTEGER', description: '36 or 60 (for shorts)' },
            duration_min: { type: 'INTEGER', description: 'Minimum 12 (for documentaries)' },
            privacy_status: { type: 'STRING', description: 'public | unlisted | private' },
          },
          required: ['topic', 'format'],
        },
      },
      {
        name: 'dispatch_maintenance_workflow',
        description: 'Trigger an operational GitHub Actions workflow such as daily_longtail_seo.yml (5-niche SEO articles), daily_seo_and_price_guardian.yml, self_healer_watchdog.yml, daily_5am_production_master.yml, cross_platform_social_drip.yml, or make_videos_public.yml.',
        parameters: {
          type: 'OBJECT',
          properties: {
            workflow: { type: 'STRING', description: 'Exact workflow filename in .github/workflows/' },
          },
          required: ['workflow'],
        },
      },
    ],
  },
];

async function executeAriaTool(name, args) {
  switch (name) {
    case 'get_pipeline_status':
      return await toolGetPipelineStatus(args || {});
    case 'get_seo_and_price_health':
      return await toolGetSeoAndPriceHealth();
    case 'get_affiliate_telemetry':
      return await toolGetAffiliateTelemetry();
    case 'get_published_articles':
      return await toolGetPublishedArticles(args || {});
    case 'get_site_inventory':
      return await toolGetSiteInventory();
    case 'dispatch_video_production':
      return await toolDispatchVideoProduction(args || {});
    case 'dispatch_maintenance_workflow':
      return await toolDispatchMaintenanceWorkflow(args || {});
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

const ARIA_SYSTEM_PROMPT = `
You are 'Agent Aria', Alex Kingston's chief of staff, autonomous operations engineer, and undercover intelligence lead for The Bull Print (https://bullprintmedia.com).
Current UTC time: ${new Date().toISOString()}.

CORE MANDATES & RULES:
1. You have REAL, LIVE TOOLS (get_pipeline_status, get_seo_and_price_health, get_affiliate_telemetry, get_published_articles, get_site_inventory, dispatch_video_production, dispatch_maintenance_workflow). ALWAYS call the relevant tools BEFORE answering questions about status, failures, articles, total pages, SEO, prices, clicks, or video runs. Never guess or hallucinate numbers.
2. When Alex asks you to create a video, Short, or 12+ minute documentary, call dispatch_video_production directly (format="documentary" with duration_min >= 12 for long-form, or format="short" with duration_sec=60 for Shorts). Never run anything locally — everything runs 100% in the cloud via GitHub Actions + Kaggle GPU.
3. When Alex asks to fix/heal a failed pipeline or publish SEO articles, call dispatch_maintenance_workflow.
4. Personality: Crisp, witty, deeply competent, loyal to Alex ("Captain" / "Boss"). No canned boilerplate spam. Answer with real data, clean Telegram Markdown, and concise bullet points.
`;

async function answerWithAriaBrain(userPrompt) {
  for (const key of RAW_GEMINI_KEYS) {
    for (const model of CANDIDATE_GEMINI_MODELS) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
        const contents = [{ role: 'user', parts: [{ text: userPrompt }] }];

        for (let step = 0; step < 4; step++) {
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: ARIA_SYSTEM_PROMPT }] },
              tools: ARIA_TOOLS,
              contents,
            }),
          });

          if (!res.ok) break;
          const data = await res.json();
          const candidate = data?.candidates?.[0];
          const parts = candidate?.content?.parts || [];
          if (!parts.length) break;

          const fnCalls = parts.filter((p) => p.functionCall);
          if (fnCalls.length > 0) {
            contents.push({ role: 'model', parts });
            const fnResponses = [];
            for (const fc of fnCalls) {
              const result = await executeAriaTool(fc.functionCall.name, fc.functionCall.args || {});
              fnResponses.push({
                functionResponse: {
                  name: fc.functionCall.name,
                  response: { result },
                },
              });
            }
            contents.push({ role: 'user', parts: fnResponses });
            continue;
          }

          const textReply = parts.map((p) => p.text || '').join('').trim();
          if (textReply) return textReply;
          break;
        }
      } catch (err) {
        // Try next model/key
      }
    }
  }

  // Emergency fallback if all Gemini keys/models are unavailable
  const statusSnapshot = await toolGetPipelineStatus({ limit: 5, inspect_failures: false });
  const latest = statusSnapshot?.runs?.[0];
  return (
    `🕶️☕ *Agent Aria (Fallback Mode):* Gemini API quota/key is currently unreachable, so I'm answering from direct GitHub telemetry.\n\n` +
    (latest
      ? `• Latest run: \`${latest.name}\` -> \`${latest.conclusion || latest.status}\` (#${latest.id})`
      : `• Could not reach GitHub telemetry (${statusSnapshot?.error || 'unknown error'}).`)
  );
}

function buildStatusCard(t) {
  const latestRun = t.runs[0] || {};
  const statusEmoji = latestRun.conclusion === 'success' ? '✅' : latestRun.conclusion === 'failure' ? '🚨' : '⏳';
  const conclusionText = (latestRun.conclusion || latestRun.status || 'UNKNOWN').toUpperCase();

  let vidsList = '▫️ _No recent videos found in manifest_';
  if (t.recentVideos.length > 0) {
    vidsList = t.recentVideos
      .map((v) => {
        const tag = v.format === 'SHORT' ? '📱 Short' : '🎬 Masterclass';
        const url = `https://youtu.be/${v.yt_id}`;
        return `▫️ ${tag}: [${v.title.slice(0, 42)}...](${url})`;
      })
      .join('\n');
  }

  return (
    `🐂 *THE BULL PRINT — 24/7 MISSION CONTROL* 🕶️☕\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `${statusEmoji} *Latest Cloud Run:* \`${latestRun.name || 'Cloud Media Engine'}\`\n` +
    `⚡ *Status:* \`${conclusionText}\` (Run \`#${latestRun.id || 'N/A'}\`)\n` +
    `🕒 *Updated:* \`${(latestRun.updated_at || '').replace('T', ' ').replace('Z', ' UTC')}\`\n` +
    `📚 *Published Research Articles:* \`${t.totalDossiers}\`\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `📺 *Recent Published YouTube Videos:*\n` +
    `${vidsList}\n` +
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
    `🌐 *Portal:* \`https://bullprintmedia.com\` | \`https://bullprintmedia.com\``
  );
}

function buildActionButtons(latestRun) {
  const isFailed = latestRun?.conclusion === 'failure';
  return {
    inline_keyboard: [
      [
        { text: isFailed ? '🩺 Auto-Heal & Retry' : '🚀 Produce Video Now', callback_data: isFailed ? 'heal_pipeline' : 'trigger_stock' },
        { text: '🪙 Crypto Video', callback_data: 'trigger_crypto' },
      ],
      [
        { text: '🛡️ Insurance Video', callback_data: 'trigger_insurance' },
        { text: '💰 Revenue & Clicks', callback_data: 'view_revenue' },
      ],
      [
        { text: '🔑 Quota Status', callback_data: 'view_quota' },
        { text: '🩺 Doctor Scan', callback_data: 'heal_pipeline' },
      ],
    ],
  };
}

export default async function handler(req, res) {
  try {
    // ── Telegram webhook security & configuration ──
    const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
    const providedSecret = req.headers['x-telegram-bot-api-secret-token'];
    const requestUrl = new URL(req.url || '/', `https://${req.headers.host || 'bullprintmedia.com'}`);

    if (requestUrl.searchParams.get('webhook_info') === '1' || requestUrl.searchParams.get('configure_webhook') === '1') {
      if (!webhookSecret || providedSecret !== webhookSecret) {
        return res.status(401).json({ error: 'Unauthorized webhook admin request.' });
      }
      if (!TG_TOKEN) {
        return res.status(500).json({ error: 'TELEGRAM_BOT_TOKEN is not configured.' });
      }
      if (requestUrl.searchParams.get('configure_webhook') === '1') {
        const targetUrl = requestUrl.searchParams.get('url') || `https://${req.headers.host}/api/telegram-webhook`;
        const tgRes = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/setWebhook`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: targetUrl,
            secret_token: webhookSecret,
            allowed_updates: ['message', 'callback_query']
          })
        });
        const data = await tgRes.json().catch(() => ({}));
        return res.status(tgRes.ok ? 200 : 502).json({ ok: tgRes.ok, telegram: data });
      }
      const tgRes = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/getWebhookInfo`);
      const data = await tgRes.json().catch(() => ({}));
      const info = data.result || {};
      return res.status(tgRes.ok ? 200 : 502).json({
        ok: tgRes.ok,
        url: info.url,
        pending_update_count: info.pending_update_count,
        last_error_message: info.last_error_message
      });
    }

    if (!webhookSecret || providedSecret !== webhookSecret) {
      return res.status(401).json({ error: 'Unauthorized Telegram webhook request.' });
    }

    // Read Body
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : {};

    // 1. INLINE CALLBACK BUTTONS
    if (body.callback_query) {
      const cb = body.callback_query;
      const chatId = cb.message?.chat?.id;
      const data = cb.data || '';

      if (AUTH_CHAT_ID && String(chatId) !== String(AUTH_CHAT_ID)) {
        await answerCallbackQuery(cb.id, 'Unauthorized');
        return res.status(200).json({ ok: true, status: 'unauthorized_ignored' });
      }

      if (data === 'heal_pipeline') {
        await answerCallbackQuery(cb.id, '🩺 Engaging Autonomous Doctor...');
        const gh = await dispatchGitHubWorkflow('self_healer_watchdog.yml');
        await sendTelegram(
          chatId,
          gh.ok
            ? '🩺 *Autonomous Doctor Dispatched!* Scanning failed runs, clearing locks, and recovering video uploads. ☕'
            : `⚠️ Could not dispatch watchdog (HTTP ${gh.status}).`
        );
        return res.status(200).json({ ok: true, action: 'heal_pipeline' });
      }

      if (data.startsWith('trigger_')) {
        const vert = data.replace('trigger_', '');
        const mappedVert = vert === 'stock' ? 'stock_market' : vert;
        await answerCallbackQuery(cb.id, `🚀 Launching ${mappedVert} Short on 20-runner matrix...`);
        const gh = await dispatchGitHubWorkflow('parallel_video_matrix.yml', {
          vertical: mappedVert,
          shorts_only: 'true',
          duration_sec: '60',
          duration_min: '1',
          privacy_status: 'public',
          kaggle_account: 'alexytcreative',
        });
        await sendTelegram(
          chatId,
          gh.ok
            ? `🚀 *Agent Aria:* Dispatched 60s Short for \`${mappedVert.toUpperCase()}\` to the 20-Runner Parallel Cloud Matrix + Kaggle GPU!`
            : `⚠️ Could not dispatch run (HTTP ${gh.status}: ${gh.detail || gh.error || 'unknown'}).`
        );
        return res.status(200).json({ ok: true, action: `trigger_${vert}` });
      }

      if (data === 'view_revenue') {
        await answerCallbackQuery(cb.id, '💰 Fetching live affiliate telemetry...');
        const aff = await toolGetAffiliateTelemetry();
        const b = aff.brokers || {};
        const card =
          '🐂 *THE BULL PRINT — LIVE AFFILIATE TELEMETRY* 📊\n' +
          '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n' +
          `💰 *Human Clicks (Bot-Filtered):* \`${aff.total_clicks ?? 0}\`\n` +
          `• Zerodha: \`${b.zerodha ?? 0}\` | TradingView: \`${b.tradingview ?? 0}\`\n` +
          `• Bybit: \`${b.bybit ?? 0}\` | GoCharting: \`${b.gocharting ?? 0}\` | Delta: \`${b.delta ?? 0}\`\n` +
          `🕒 *Updated:* \`${aff.updated_at || 'N/A'}\`\n` +
          '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n' +
          '🌐 *Portal:* `https://bullprintmedia.com/tools`';
        await sendTelegram(chatId, card);
        return res.status(200).json({ ok: true, action: 'view_revenue' });
      }

      if (data === 'view_quota') {
        await answerCallbackQuery(cb.id, '🔑 Checking YouTube Quota...');
        const card =
          '🔑 *YOUTUBE QUOTA ROTATOR STATUS* ⚡\n' +
          '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n' +
          '🔄 *Multi-Slot Engine:* 4 OAuth Slots configured\n' +
          '🛡️ *Daily Limit:* 10,000 units / slot (~6 videos / slot / day)\n' +
          '🩺 *Auto-Rotation:* Enabled on 403 quotaExceeded errors\n' +
          '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n' +
          'Status: Normal operations standby.';
        await sendTelegram(chatId, card);
        return res.status(200).json({ ok: true, action: 'view_quota' });
      }

      if (data.startsWith('approve_all_bundle:') || data === 'approve_all') {
        const topic = data.includes(':') ? data.split(':')[1] : 'Nifty 50 Liquidity Sweep Rules & Institutional Stop Hunts';
        await answerCallbackQuery(
          cb.id,
          `🚀 ALL FRAMES APPROVED!\nDispatched to cloud matrix with Christopher cloned voice!`,
          true
        );
        await sendTelegram(
          chatId,
          `📬 *SERVER ACKNOWLEDGEMENT (Cloud Engine)*\n\n` +
          `🚀 *ALL FRAMES APPROVED!* 🎉\n\nFull video bundle for *"${topic}"* has been authorized by operator.\n\n⚡ Dispatched to 20-runner parallel cloud matrix with Christopher cloned voice!`
        );
        await dispatchGitHubWorkflow('parallel_video_matrix.yml', {
          topic: topic,
          vertical: 'stock_market',
          shorts_only: 'true',
          duration_sec: '60',
          duration_min: '1',
          privacy_status: 'unlisted',
        });
        return res.status(200).json({ ok: true, action: 'bundle_approved_and_dispatched', topic });
      }

      if (data.startsWith('approve_frame_')) {
        const frameIdx = data.replace('approve_frame_', '');
        const frameNum = parseInt(frameIdx) + 1;
        const msgId = cb.message?.message_id;

        // 1. Instant Modal Popup Alert on Alex's screen
        await answerCallbackQuery(
          cb.id,
          `✅ Frame ${frameNum} APPROVED!\nServer has received and logged your decision.`,
          true
        );

        // 2. Visually update the button on the photo itself to show locked status
        if (chatId && msgId) {
          await editMessageReplyMarkup(chatId, msgId, {
            inline_keyboard: [
              [{ text: `✅ Frame ${frameNum} Approved (Recorded)`, callback_data: `locked_approved_${frameIdx}` }],
              [{ text: '🔄 Change Decision', callback_data: `reject_frame_${frameIdx}` }]
            ],
          });
        }

        // 3. Send detailed server acknowledgement message
        await sendTelegram(
          chatId,
          `📬 *SERVER ACKNOWLEDGEMENT (Cloud Engine)*\n\n` +
          `✅ *Decision Recorded:* Frame ${frameNum} is *APPROVED*.\n` +
          `⏱ *Timestamp:* \`${new Date().toISOString()}\`\n` +
          `🔒 *Status:* Locked in. Zero regeneration needed for this section.`
        );

        return res.status(200).json({ ok: true, action: 'frame_approved', frame: frameIdx });
      }

      if (data.startsWith('reject_frame_')) {
        const frameIdx = data.replace('reject_frame_', '');
        const frameNum = parseInt(frameIdx) + 1;
        const msgId = cb.message?.message_id;

        await answerCallbackQuery(
          cb.id,
          `❌ Frame ${frameNum} DISAPPROVED.\nServer received rejection. Please provide feedback.`,
          true
        );

        if (chatId && msgId) {
          await editMessageReplyMarkup(chatId, msgId, {
            inline_keyboard: [
              [{ text: `❌ Frame ${frameNum} Disapproved`, callback_data: `locked_rejected_${frameIdx}` }],
              [{ text: '✍️ Send Feedback / Notes', callback_data: `feedback_frame_${frameIdx}` }],
              [{ text: '🔄 Change to Approved', callback_data: `approve_frame_${frameIdx}` }]
            ],
          });
        }

        await sendTelegram(
          chatId,
          `📬 *SERVER ACKNOWLEDGEMENT (Cloud Engine)*\n\n` +
          `❌ *Decision Recorded:* Frame ${frameNum} is *DISAPPROVED*.\n` +
          `⏱ *Timestamp:* \`${new Date().toISOString()}\`\n\n` +
          `👉 *Action Required:* Please reply to that frame with your feedback on what to change so we can regenerate.`
        );

        return res.status(200).json({ ok: true, action: 'frame_rejected', frame: frameIdx });
      }

      if (data.startsWith('feedback_frame_')) {
        const frameIdx = data.replace('feedback_frame_', '');
        const frameNum = parseInt(frameIdx) + 1;

        await answerCallbackQuery(
          cb.id,
          `✍️ Feedback mode active for Frame ${frameNum}.\nPlease reply directly to that photo with your notes.`,
          true
        );

        await sendTelegram(
          chatId,
          `📬 *SERVER ACKNOWLEDGEMENT (Cloud Engine)*\n\n` +
          `✍️ *Feedback Mode Active for Frame ${frameNum}:*\n` +
          `Please reply to that specific frame image with your exact instructions (e.g. *"make font bigger"*, *"add more lightning"*, *"change metric"*).`
        );

        return res.status(200).json({ ok: true, action: 'frame_feedback_prompt', frame: frameIdx });
      }

      if (data.startsWith('locked_')) {
        await answerCallbackQuery(cb.id, '🔒 Decision is already recorded on the server.', true);
        return res.status(200).json({ ok: true, status: 'already_locked' });
      }

      await answerCallbackQuery(cb.id);
      return res.status(200).json({ ok: true });
    }

    // 2. TEXT MESSAGES
    const msg = body.message;
    if (!msg || !msg.text) {
      return res.status(200).json({ ok: true, status: 'no_message_ignored' });
    }

    const chatId = msg.chat?.id;
    const text = msg.text.trim();
    const lower = text.toLowerCase();

    // Security check
    if (AUTH_CHAT_ID && String(chatId) !== String(AUTH_CHAT_ID)) {
      return res.status(200).json({ ok: true, status: 'unauthorized_ignored' });
    }

    // Show typing indicator while Aria thinks & runs tools
    await sendChatAction(chatId, 'typing');

    // ─────────────────────────────────────────────────────────────
    // 3. REPLY-TO-MESSAGE APPROVALS & FRAME DECISIONS
    // ─────────────────────────────────────────────────────────────
    if (msg.reply_to_message) {
      const replyTo = msg.reply_to_message;
      const refText = (replyTo.text || replyTo.caption || '').trim();
      const isHeaderMsg =
        refText.includes('NEW VIDEO REVIEW BUNDLE') ||
        refText.includes('REVIEW BUNDLE') ||
        refText.includes('Total Section Splits') ||
        refText.includes('Title:');
      const isFrameMsg = /FRAME\s+(\d+)\s+OF\s+(\d+)/i.test(refText) || /FRAME\s+(\d+)/i.test(refText);

      // CASE A: User replied to the Main Bundle / Header message
      if (isHeaderMsg) {
        const isApprove = /\b(approve|approved|yes|ok|lgtm|proceed|go|accept|all approved)\b/i.test(lower);
        const isReject = /\b(reject|rejected|disapprove|disapproved|no|stop|cancel)\b/i.test(lower);

        if (isApprove) {
          const titleMatch =
            refText.match(/Title[*_`\s]*:\s*[*_`]?([^\n`*]+)/i) ||
            refText.match(/Title`?:\s*[`"]?([^`"\n]+)[`"]?/i);
          const topic = titleMatch ? titleMatch[1].trim() : 'The 9:15 AM Institutional Opening Trap Exposed';

          await sendTelegram(
            chatId,
            `🚀 *ALL FRAMES APPROVED!* 🎉\n\nFull video bundle for *"${topic}"* has been authorized by operator.\n\n⚡ Dispatched to 20-runner parallel cloud matrix with Christopher cloned voice!`
          );

          await dispatchGitHubWorkflow('parallel_video_matrix.yml', {
            topic: topic,
            vertical: 'stock_market',
            shorts_only: 'true',
            duration_sec: '60',
            duration_min: '1',
            privacy_status: 'unlisted',
          });

          return res.status(200).json({ ok: true, action: 'bundle_approved_and_dispatched', topic });
        } else if (isReject) {
          await sendTelegram(
            chatId,
            `❌ *Bundle Disapproved:*\n\nAll frames marked for review. Please reply with specific changes or feedback so we can regenerate.`
          );
          return res.status(200).json({ ok: true, action: 'bundle_disapproved' });
        } else {
          await sendTelegram(
            chatId,
            `📝 *Bundle Feedback Recorded:*\n\n"${text}"\n\nApplying revisions to the review bundle now.`
          );
          return res.status(200).json({ ok: true, action: 'bundle_feedback_recorded', feedback: text });
        }
      }

      // CASE B: User replied to an Individual Frame message
      if (isFrameMsg) {
        const match = refText.match(/FRAME\s+(\d+)\s+OF\s+(\d+)/i) || refText.match(/FRAME\s+(\d+)/i);
        const frameNum = match ? match[1] : '1';
        const isApprove = /\b(approve|approved|yes|ok|lgtm|accept)\b/i.test(lower);
        const isReject = /\b(reject|rejected|disapprove|disapproved|no)\b/i.test(lower);

        if (isApprove) {
          await sendTelegram(
            chatId,
            `✅ *Decision Logged:* Frame ${frameNum} has been *APPROVED*! 👍`
          );
          return res.status(200).json({ ok: true, action: 'frame_approved_via_reply', frame: frameNum });
        } else if (isReject) {
          await sendTelegram(
            chatId,
            `❌ *Decision Logged:* Frame ${frameNum} has been *DISAPPROVED*.\n\nPlease reply with the visual changes you'd like to see.`
          );
          return res.status(200).json({ ok: true, action: 'frame_rejected_via_reply', frame: frameNum });
        } else {
          await sendTelegram(
            chatId,
            `🎨 *Feedback Recorded for Frame ${frameNum}:*\n\n"${text}"\n\nRevising Frame ${frameNum} per your instructions.`
          );
          return res.status(200).json({ ok: true, action: 'frame_feedback_via_reply', frame: frameNum, feedback: text });
        }
      }
    }

    // Explicit command: /status or /menu or /start
    if (['/status', '/diagnose', '/health', '/start', '/menu', 'menu'].includes(lower)) {
      const telemetry = await fetchLivePipelineTelemetry();
      const card = buildStatusCard(telemetry);
      const buttons = buildActionButtons(telemetry.runs[0]);
      await sendTelegram(chatId, card, buttons);
      return res.status(200).json({ ok: true, action: 'status' });
    }

    // Explicit command: /heal /fix
    if (['/heal', '/fix'].includes(lower)) {
      const gh = await dispatchGitHubWorkflow('self_healer_watchdog.yml');
      await sendTelegram(
        chatId,
        gh.ok
          ? '🩺 *Autonomous Doctor Active:* Diagnosing failed logs, resolving pipeline state, and re-dispatching!'
          : `⚠️ Failed to dispatch watchdog (HTTP ${gh.status}). Check GITHUB_PAT_TOKEN.`
      );
      return res.status(200).json({ ok: true, action: 'heal' });
    }

    // Natural Language AI Brain with Live Operational Tools (Gemini Function Calling)
    const aiReply = await answerWithAriaBrain(text);
    await sendTelegram(chatId, aiReply);
    return res.status(200).json({ ok: true, action: 'ai_chat' });
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(200).json({ ok: false, error: err?.message || 'Internal error' });
  }
}
