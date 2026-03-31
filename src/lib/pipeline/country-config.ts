export interface CountryConfig {
  code: string
  name: string
  languages: string[]
  region: string

  // Classification context injected into AI prompts
  classificationContext: string

  // Reddit subreddits to scrape
  subreddits: string[]

  // Telegram channels to monitor
  telegramChannels: string[]

  // Regional news RSS feeds
  newsRssFeeds: string[]

  // Google News locale (hl, gl, ceid)
  googleNewsLocale: { hl: string; gl: string; ceid: string }

  // Twitter search language filters
  twitterLangs: string[]

  // Media/news outlet handles to filter out
  mediaHandles: string[]

  // Politician/official handles to filter out
  politicianHandles: string[]

  // Name patterns that indicate official/institutional accounts
  officialTitlePatterns: string[]

  // Colloquial terms the AI should understand (slang → meaning)
  slang: Record<string, string>
}

// ─── Lebanon ─────────────────────────────────────────────────────────

const LEBANON: CountryConfig = {
  code: 'LB',
  name: 'Lebanon',
  languages: ['ar', 'en', 'fr'],
  region: 'Middle East',

  classificationContext: `Expert on Lebanese discourse. Sectarian power-sharing, Oct 17 revolution, 2020 port explosion, economic collapse, BDL/EDL/Ogero/MITAI. Arabic-English-French code-switching. "kellon ya3ne kellon"=anti-establishment, "wasta"=corruption, "bas khalas"=fed up, "ma fi kahraba"=electricity crisis. Sentiment 50 for gov initiative is positive in Lebanese context. Dark humor is the default register.`,

  subreddits: ['lebanon', 'Lebanese', 'arabs', 'middleeast'],

  telegramChannels: ['LebaneseForces', 'MTVLebanon', 'megaphone_lb', 'alakhbar_lb'],

  newsRssFeeds: ['https://today.lorientlejour.com/rss', 'https://www.the961.com/feed/'],

  googleNewsLocale: { hl: 'en', gl: 'LB', ceid: 'LB:en' },

  twitterLangs: ['en', 'ar'],

  mediaHandles: [
    'lbcilebanon', 'lbcigroup', 'lbcnews', 'mtvlebanon', 'naharnet',
    'dailystarleb', 'lorienttoday', 'lorientlejour', 'the961',
    'otv_lebanon', 'nna_leb', 'elnashra', 'anbaaonline',
    'janoubia', 'megaphone_news', 'megaphonelb',
    'almanar', 'almanarnews',
  ],

  politicianHandles: [
    'fmakhzoumi', 'fouadmakhzoumi',
    'gebranbassil', 'gebran_bassil',
    'najibmikati', 'najib_mikati',
    'nabihberri', 'nabih_berri',
    'saadhariri', 'saad_hariri',
    'suleimanfrangieh', 'suleiman_frangieh',
    'samirgeagea', 'samir_geagea',
    'michelaoun', 'michel_aoun',
    'walidjumblatt', 'walid_jumblatt',
    'nawafsalam', 'nawaf_salam',
    'josephaoun', 'joseph_aoun',
    'samygemayel', 'samy_gemayel',
    'talalarslan', 'talal_arslan',
  ],

  officialTitlePatterns: ['نائب', 'وزير', 'رئيس', 'سفير', 'حاكم', 'محافظ'],

  slang: {
    'kellon ya3ne kellon': 'anti-establishment (all of them means all of them)',
    wasta: 'corruption / nepotism',
    'bas khalas': 'enough / fed up',
    'ma fi kahraba': 'no electricity (infrastructure complaint)',
    yalla: 'lets go / come on',
    wallah: 'I swear (emphasis)',
    khalas: 'enough / done',
    ya3ni: 'meaning / like',
    haram: 'shame / pity',
    inshallah: 'God willing (sometimes sarcastic)',
  },
}

// ─── Saudi Arabia ────────────────────────────────────────────────────

const SAUDI_ARABIA: CountryConfig = {
  code: 'SA',
  name: 'Saudi Arabia',
  languages: ['ar', 'en'],
  region: 'Middle East',

  classificationContext: `Expert on Saudi discourse. Vision 2030, MBS era, social reforms (women driving, entertainment), NEOM mega-project, oil dependency diversification, religious authority evolution, kafala system, Saudi nationalism vs pan-Arab. Criticism is often indirect/coded. "الرؤية" = Vision 2030. Support for modernization may coexist with traditional values. Tourism opening (AlUla, Red Sea). Sports investment (PIF/Newcastle, LIV Golf). Riyadh vs Jeddah cultural differences.`,

  subreddits: ['saudiarabia', 'arabs', 'middleeast'],

  telegramChannels: [],

  newsRssFeeds: ['https://www.arabnews.com/rss.xml'],

  googleNewsLocale: { hl: 'ar', gl: 'SA', ceid: 'SA:ar' },

  twitterLangs: ['ar', 'en'],

  mediaHandles: [
    'arabnews', 'saborat', 'alarabiya', 'alarabiya_eng',
    'skynewsarabia', 'okaborat', 'spa_gov',
  ],

  politicianHandles: [
    'kaborat', 'maborat',
  ],

  officialTitlePatterns: ['أمير', 'وزير', 'ولي العهد', 'سفير'],

  slang: {
    الرؤية: 'Vision 2030',
    يعني: 'meaning / like',
    والله: 'I swear (emphasis)',
    خلاص: 'enough / done',
    يلا: 'lets go',
  },
}

// ─── Egypt ───────────────────────────────────────────────────────────

const EGYPT: CountryConfig = {
  code: 'EG',
  name: 'Egypt',
  languages: ['ar', 'en'],
  region: 'Middle East',

  classificationContext: `Egyptian discourse: Sisi era, self-censorship (criticism is indirect/humor), economic pressure from IMF loans, Egyptian pound devaluation, Suez Canal economics, new capital city project. Egyptian Arabic + memes are primary vehicles. "El nas mesh la2ya takol" = economic criticism. Twitter/X and TikTok are primary platforms. Humor masks genuine frustration.`,

  subreddits: ['Egypt', 'arabs', 'middleeast'],

  telegramChannels: ['AlMasryAlYoum'],

  newsRssFeeds: ['https://www.egypttoday.com/RSS'],

  googleNewsLocale: { hl: 'ar', gl: 'EG', ceid: 'EG:ar' },

  twitterLangs: ['ar', 'en'],

  mediaHandles: ['alaborat', 'youm7', 'caironews', 'masaborat'],

  politicianHandles: [],

  officialTitlePatterns: ['رئيس', 'وزير', 'محافظ', 'سفير'],

  slang: {
    'el nas mesh la2ya takol': 'people cant afford to eat',
    'ya basha': 'sir/boss (often ironic)',
    'balad': 'country (emotional reference)',
  },
}

// ─── Nigeria ─────────────────────────────────────────────────────────

const NIGERIA: CountryConfig = {
  code: 'NG',
  name: 'Nigeria',
  languages: ['en', 'pcm'],
  region: 'Africa',

  classificationContext: `Nigerian discourse: EndSARS movement aftermath, North-South dynamics, naira devaluation, fuel subsidies, insecurity (Boko Haram, banditry). Pidgin English common on social media. "Sapa" = broke/poverty, "Japa" = emigrating abroad. Twitter/X is the primary platform for political discourse. Youth frustration with governance is a dominant theme.`,

  subreddits: ['Nigeria', 'naija', 'africa'],

  telegramChannels: ['naikiLive'],

  newsRssFeeds: ['https://punchng.com/feed/'],

  googleNewsLocale: { hl: 'en', gl: 'NG', ceid: 'NG:en' },

  twitterLangs: ['en'],

  mediaHandles: ['channelstv', 'premiumtimesng', 'paborat'],

  politicianHandles: [],

  officialTitlePatterns: ['governor', 'senator', 'minister', 'president'],

  slang: {
    sapa: 'poverty / broke',
    japa: 'emigrating abroad',
    'wahala dey': 'trouble / problems',
    'na so': 'thats how it is',
    oga: 'boss (sometimes ironic)',
  },
}

// ─── India ───────────────────────────────────────────────────────────

const INDIA: CountryConfig = {
  code: 'IN',
  name: 'India',
  languages: ['en', 'hi'],
  region: 'South Asia',

  classificationContext: `Indian discourse: BJP vs opposition dynamics, communal tensions, tech industry vs rural divide, regional language diversity. "Acche din" = good days (Modi promise, often ironic). Cricket analogies common in political discourse. WhatsApp forwards shape public opinion. IT cell / troll army accusations from both sides. Caste dynamics underpin many debates.`,

  subreddits: ['india', 'IndiaSpeaks', 'unitedstatesofindia'],

  telegramChannels: [],

  newsRssFeeds: ['https://www.thehindu.com/news/national/feeder/default.rss'],

  googleNewsLocale: { hl: 'en', gl: 'IN', ceid: 'IN:en' },

  twitterLangs: ['en', 'hi'],

  mediaHandles: ['ndtv', 'timesofindia', 'hindustantimes', 'indiatoday', 'thehindu'],

  politicianHandles: [],

  officialTitlePatterns: ['minister', 'mp', 'chief minister', 'governor', 'मंत्री'],

  slang: {
    'acche din': 'good days (often ironic political promise)',
    jugaad: 'creative workaround / hack',
    'sab changa si': 'everything is fine (sarcastic)',
  },
}

// ─── UK ──────────────────────────────────────────────────────────────

const UK: CountryConfig = {
  code: 'GB',
  name: 'UK',
  languages: ['en'],
  region: 'Europe',

  classificationContext: `British discourse: post-Brexit fallout, NHS crisis, cost of living, housing crisis, immigration. British understatement: "not entirely convinced" = strongly opposed. Class dynamics influence framing. "Levelling up" = regional inequality policy. Scottish independence, Northern Ireland protocol. Tabloid vs broadsheet divide in framing.`,

  subreddits: ['unitedkingdom', 'ukpolitics', 'CasualUK'],

  telegramChannels: [],

  newsRssFeeds: ['https://feeds.bbci.co.uk/news/rss.xml'],

  googleNewsLocale: { hl: 'en', gl: 'GB', ceid: 'GB:en' },

  twitterLangs: ['en'],

  mediaHandles: ['bbcnews', 'skynews', 'guardian', 'telegraph', 'independent'],

  politicianHandles: [],

  officialTitlePatterns: ['mp', 'minister', 'prime minister', 'chancellor', 'secretary'],

  slang: {
    'not entirely convinced': 'strongly opposed (understatement)',
    'levelling up': 'regional inequality policy',
    'a bit much': 'completely unacceptable',
  },
}

// ─── USA ─────────────────────────────────────────────────────────────

const USA: CountryConfig = {
  code: 'US',
  name: 'USA',
  languages: ['en', 'es'],
  region: 'North America',

  classificationContext: `American discourse: deep partisan polarization, same event gets opposite narratives from red/blue media. Culture war issues dominate. "MAGA" vs "progressive" framing. Gun control, abortion, immigration, healthcare are perennial flashpoints. Social media echo chambers amplify division. Swing state dynamics matter for context. Corporate influence on politics is a bipartisan complaint.`,

  subreddits: ['politics', 'PoliticalDiscussion', 'NeutralPolitics'],

  telegramChannels: [],

  newsRssFeeds: ['https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml'],

  googleNewsLocale: { hl: 'en', gl: 'US', ceid: 'US:en' },

  twitterLangs: ['en'],

  mediaHandles: [
    'cnn', 'foxnews', 'msnbc', 'nytimes', 'washingtonpost',
    'nbcnews', 'cbsnews', 'abcnews', 'thehill', 'politico', 'axios',
  ],

  politicianHandles: [],

  officialTitlePatterns: ['senator', 'representative', 'governor', 'president', 'secretary'],

  slang: {
    MAGA: 'Make America Great Again (Trump movement)',
    woke: 'socially progressive (used pejoratively by right)',
    'both sides': 'false equivalence criticism',
  },
}

// ─── France ──────────────────────────────────────────────────────────

const FRANCE: CountryConfig = {
  code: 'FR',
  name: 'France',
  languages: ['fr', 'en'],
  region: 'Europe',

  classificationContext: `French discourse: social movements (gilets jaunes legacy), pension reform protests, immigration/laïcité debates, banlieue dynamics. France has strong protest culture. "Manif" = demonstration. Left-right spectrum more fragmented than Anglo world. Macron era polarization. Francophone African diaspora voice matters. Verlan slang in youth discourse.`,

  subreddits: ['france', 'europe', 'rance'],

  telegramChannels: [],

  newsRssFeeds: [],

  googleNewsLocale: { hl: 'fr', gl: 'FR', ceid: 'FR:fr' },

  twitterLangs: ['fr', 'en'],

  mediaHandles: ['france24', 'lemondefr', 'leparisien', 'bfmtv'],

  politicianHandles: [],

  officialTitlePatterns: ['député', 'ministre', 'président', 'sénateur', 'maire'],

  slang: {
    manif: 'demonstration / protest',
    ras: "ras-le-bol (fed up)",
    banlieue: 'suburbs (often socioeconomically marginalized areas)',
  },
}

// ─── Registry ────────────────────────────────────────────────────────

const CONFIGS: Record<string, CountryConfig> = {
  Lebanon: LEBANON,
  'Saudi Arabia': SAUDI_ARABIA,
  Egypt: EGYPT,
  Nigeria: NIGERIA,
  India: INDIA,
  UK: UK,
  USA: USA,
  France: FRANCE,
}

const DEFAULT_CONFIG: CountryConfig = {
  code: '',
  name: '',
  languages: ['en'],
  region: 'Global',
  classificationContext: 'Classify public opinion posts. Read for intent, not surface tone. Sarcasm/humor may mask real positions.',
  subreddits: [],
  telegramChannels: [],
  newsRssFeeds: [],
  googleNewsLocale: { hl: 'en', gl: 'US', ceid: 'US:en' },
  twitterLangs: ['en'],
  mediaHandles: [],
  politicianHandles: [],
  officialTitlePatterns: ['minister', 'president', 'governor', 'senator', 'ambassador'],
  slang: {},
}

export function getCountryConfig(country: string): CountryConfig {
  return CONFIGS[country] ?? { ...DEFAULT_CONFIG, name: country, subreddits: [country.toLowerCase()] }
}

export function listCountries(): string[] {
  return Object.keys(CONFIGS)
}

const GLOBAL_SUBS = ['worldnews', 'technology', 'economics', 'geopolitics']

export function getSubreddits(country: string): string[] {
  const config = getCountryConfig(country)
  return [...new Set([...config.subreddits, ...GLOBAL_SUBS])]
}
