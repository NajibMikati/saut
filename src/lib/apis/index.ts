export { flags, enabledApis } from './flags'
export type { ApiFlag } from './flags'

export { geolocateIp } from './ipgeolocation'
export type { GeoResult } from './ipgeolocation'

export { searchNewsData } from './newsdata'
export type { NewsDataArticle } from './newsdata'

export { searchWorldNews } from './worldnews'
export type { WorldNewsArticle } from './worldnews'

export { submitTranscript, getTranscript, isEnabled as isAssemblyAiEnabled, summarizeSentiment } from './assemblyai'
export type { TranscriptResult, SentimentSegment, SentimentSummary } from './assemblyai'

export { getTrendingTikToks, searchTikTok, searchYouTube } from './sociavault'
export type { SociaVaultPost, YouTubeResult } from './sociavault'

export { searchUnsplashImage } from './unsplash'

export { searchPexelsImage } from './pexels'

export { searchAllPlatforms, searchTwitter, searchRedditAD, searchLinkedIn, searchForums, isEnabled as isApiDirectEnabled } from './apidirect'
export type { ApiDirectPost, PlatformResults } from './apidirect'

export { getCountryByCode, getCountryByName, extractCountries, extractCountriesSync } from './restcountries'
export type { CountryInfo } from './restcountries'

export { findRelatedMarkets, compareWithMarket, searchKalshiMarkets, searchPolymarketMarkets } from './finfeed'
export type { MarketOdds, MarketComparison } from './finfeed'
