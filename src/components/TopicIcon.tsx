'use client'

import { useState, useCallback } from 'react'
import {
  Landmark, BarChart3, Building2, Cpu, Music2,
  Globe2, Trophy, Scale, HeartPulse, Wrench,
  type LucideIcon,
} from 'lucide-react'

export type CardIcon =
  | { type: 'icon'; Icon: LucideIcon; bg: string }
  | { type: 'flag'; code: string; bg: string }
  | { type: 'photo'; url: string; label: string; bg: string }
  | { type: 'logo'; url: string; label: string; bg: string }

export const CATEGORY_ICONS: Record<string, { Icon: LucideIcon; bg: string; fg: string }> = {
  Politics:       { Icon: Landmark,    bg: '#4338CA', fg: '#4338CA' },
  Geopolitics:    { Icon: Globe2,      bg: '#1D4ED8', fg: '#1D4ED8' },
  Economics:      { Icon: BarChart3,   bg: '#047857', fg: '#047857' },
  Economy:        { Icon: BarChart3,   bg: '#047857', fg: '#047857' },
  Companies:      { Icon: Building2,   bg: '#C2410C', fg: '#C2410C' },
  Tech:           { Icon: Cpu,         bg: '#0369A1', fg: '#0369A1' },
  Sports:         { Icon: Trophy,      bg: '#A16207', fg: '#A16207' },
  Culture:        { Icon: Music2,      bg: '#BE185D', fg: '#BE185D' },
  Society:        { Icon: HeartPulse,  bg: '#7C3AED', fg: '#7C3AED' },
  Climate:        { Icon: Globe2,      bg: '#15803D', fg: '#15803D' },
  Governance:     { Icon: Scale,       bg: '#4338CA', fg: '#4338CA' },
  Infrastructure: { Icon: Wrench,      bg: '#EA580C', fg: '#EA580C' },
  Trending:       { Icon: BarChart3,   bg: '#374151', fg: '#374151' },
}

export function getCategoryInfo(cat: string) {
  return CATEGORY_ICONS[cat] ?? CATEGORY_ICONS.Trending!
}

const W = 'https://upload.wikimedia.org/wikipedia/commons/thumb'
const WE = 'https://upload.wikimedia.org/wikipedia/en/thumb'

/* ─── People (real photos) ─── */

const PERSON_RULES: [RegExp, CardIcon][] = [
  [/\btrump\b/i,        { type: 'photo', url: `${W}/5/56/Donald_Trump_official_portrait.jpg/200px-Donald_Trump_official_portrait.jpg`, label: 'TRUMP', bg: '#1D4ED8' }],
  [/\bbiden\b/i,         { type: 'photo', url: `${W}/6/68/Joe_Biden_presidential_portrait.jpg/200px-Joe_Biden_presidential_portrait.jpg`, label: 'BIDEN', bg: '#1D4ED8' }],
  [/\bobama\b/i,         { type: 'photo', url: `${W}/8/8d/President_Barack_Obama.jpg/200px-President_Barack_Obama.jpg`, label: 'OBAMA', bg: '#1D4ED8' }],
  [/\belon\s?musk\b/i,   { type: 'photo', url: `${W}/3/34/Elon_Musk_Royal_Society_%28crop2%29.jpg/200px-Elon_Musk_Royal_Society_%28crop2%29.jpg`, label: 'ELON MUSK', bg: '#111827' }],
  [/\bputin\b/i,         { type: 'photo', url: `${W}/5/57/%D0%92%D0%BB%D0%B0%D0%B4%D0%B8%D0%BC%D0%B8%D1%80_%D0%9F%D1%83%D1%82%D0%B8%D0%BD_%2808-03-2024%29_%28cropped%29_%28higher_res%29.jpg/200px-%D0%92%D0%BB%D0%B0%D0%B4%D0%B8%D0%BC%D0%B8%D1%80_%D0%9F%D1%83%D1%82%D0%B8%D0%BD_%2808-03-2024%29_%28cropped%29_%28higher_res%29.jpg`, label: 'PUTIN', bg: '#DC2626' }],
  [/\bzelensky\b/i,      { type: 'photo', url: `${W}/d/d3/Volodymyr_Zelensky_2022_official_portrait_%28cropped%29.jpg/200px-Volodymyr_Zelensky_2022_official_portrait_%28cropped%29.jpg`, label: 'ZELENSKY', bg: '#1D4ED8' }],
  [/\bnetanyahu\b/i,     { type: 'photo', url: `${W}/7/74/Benjamin_Netanyahu%2C_February_2023.jpg/200px-Benjamin_Netanyahu%2C_February_2023.jpg`, label: 'NETANYAHU', bg: '#1D4ED8' }],
  [/\bxi\s?jinping\b/i,  { type: 'photo', url: `${W}/3/32/Xi_Jinping_2019.jpg/200px-Xi_Jinping_2019.jpg`, label: 'XI JINPING', bg: '#DC2626' }],
  [/\bmacron\b/i,        { type: 'photo', url: `${W}/f/f4/Emmanuel_Macron_in_2019.jpg/200px-Emmanuel_Macron_in_2019.jpg`, label: 'MACRON', bg: '#1D4ED8' }],
  [/\bmodi\b/i,          { type: 'photo', url: `${W}/5/5f/The_official_portrait_of_Shri_Narendra_Modi%2C_the_Prime_Minister_of_the_Republic_of_India.jpg/200px-The_official_portrait_of_Shri_Narendra_Modi%2C_the_Prime_Minister_of_the_Republic_of_India.jpg`, label: 'MODI', bg: '#EA580C' }],
  [/\berdogan\b/i,       { type: 'photo', url: `${W}/b/ba/Turkish_President_Recep_Tayyip_Erdo%C4%9Fan_in_January_2024_%28cropped%29.jpg/200px-Turkish_President_Recep_Tayyip_Erdo%C4%9Fan_in_January_2024_%28cropped%29.jpg`, label: 'ERDOGAN', bg: '#DC2626' }],
  [/\bmbs\b|mohammed bin salman|bin salman/i, { type: 'photo', url: `${W}/c/c9/%D8%A7%D9%84%D8%B5%D9%88%D8%B1%D8%A9_%D8%A7%D9%84%D8%B1%D8%B3%D9%85%D9%8A%D8%A9_%D9%84%D9%84%D8%A3%D9%85%D9%8A%D8%B1_%D9%85%D8%AD%D9%85%D8%AF_%D8%A8%D9%86_%D8%B3%D9%84%D9%85%D8%A7%D9%86_%D8%A8%D9%86_%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D8%B9%D8%B2%D9%8A%D8%B2_%D8%A2%D9%84_%D8%B3%D8%B9%D9%88%D8%AF_%28%D9%85%D9%82%D8%B5%D9%88%D8%B5%D8%A9%29.jpg/200px-%D8%A7%D9%84%D8%B5%D9%88%D8%B1%D8%A9_%D8%A7%D9%84%D8%B1%D8%B3%D9%85%D9%8A%D8%A9_%D9%84%D9%84%D8%A3%D9%85%D9%8A%D8%B1_%D9%85%D8%AD%D9%85%D8%AF_%D8%A8%D9%86_%D8%B3%D9%84%D9%85%D8%A7%D9%86_%D8%A8%D9%86_%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D8%B9%D8%B2%D9%8A%D8%B2_%D8%A2%D9%84_%D8%B3%D8%B9%D9%88%D8%AF_%28%D9%85%D9%82%D8%B5%D9%88%D8%B5%D8%A9%29.jpg`, label: 'MBS', bg: '#15803D' }],
  [/\bhariri\b/i,        { type: 'photo', url: `${W}/f/fb/Mr_Saad_HARIRI_-_Brussels_conference_%28cropped_2%29.jpg/200px-Mr_Saad_HARIRI_-_Brussels_conference_%28cropped_2%29.jpg`, label: 'HARIRI', bg: '#DC2626' }],
]

/* ─── Brands, orgs, institutions (real logos) ─── */

const LOGO_RULES: [RegExp, CardIcon][] = [
  // Tech platforms & companies
  [/\btiktok\b/i,                            { type: 'logo', url: `${WE}/a/a9/TikTok_logo.svg/200px-TikTok_logo.svg.png`, label: 'TIKTOK', bg: '#010101' }],
  [/\binstagram\b/i,                         { type: 'logo', url: `${W}/e/e7/Instagram_logo_2016.svg/200px-Instagram_logo_2016.svg.png`, label: 'INSTAGRAM', bg: '#E1306C' }],
  [/\bwhatsapp\b/i,                          { type: 'logo', url: `${W}/6/6b/WhatsApp.svg/200px-WhatsApp.svg.png`, label: 'WHATSAPP', bg: '#25D366' }],
  [/\btelegram\b/i,                          { type: 'logo', url: `${W}/8/82/Telegram_logo.svg/200px-Telegram_logo.svg.png`, label: 'TELEGRAM', bg: '#0088CC' }],
  [/\bnetflix\b/i,                           { type: 'logo', url: `${W}/0/08/Netflix_2015_logo.svg/200px-Netflix_2015_logo.svg.png`, label: 'NETFLIX', bg: '#E50914' }],
  [/\bspotify\b/i,                           { type: 'logo', url: `${W}/8/84/Spotify_icon.svg/200px-Spotify_icon.svg.png`, label: 'SPOTIFY', bg: '#1DB954' }],
  [/\buber\b/i,                              { type: 'logo', url: `${W}/5/58/Uber_logo_2018.svg/200px-Uber_logo_2018.svg.png`, label: 'UBER', bg: '#000' }],
  [/\bairbnb\b/i,                            { type: 'logo', url: `${W}/6/69/Airbnb_Logo_B%C3%A9lo.svg/200px-Airbnb_Logo_B%C3%A9lo.svg.png`, label: 'AIRBNB', bg: '#FF5A5F' }],
  [/\bamazon\b/i,                            { type: 'logo', url: `${W}/a/a9/Amazon_logo.svg/200px-Amazon_logo.svg.png`, label: 'AMAZON', bg: '#FF9900' }],
  [/\bmicrosoft\b/i,                         { type: 'logo', url: `${W}/9/96/Microsoft_logo_%282012%29.svg/200px-Microsoft_logo_%282012%29.svg.png`, label: 'MICROSOFT', bg: '#737373' }],
  [/\bmeta\b|facebook/i,                     { type: 'logo', url: `${W}/7/7b/Meta_Platforms_Inc._logo.svg/200px-Meta_Platforms_Inc._logo.svg.png`, label: 'META', bg: '#0668E1' }],
  [/\b(?:bitcoin|btc)\b/i,                   { type: 'logo', url: `${W}/4/46/Bitcoin.svg/200px-Bitcoin.svg.png`, label: 'BTC', bg: '#F7931A' }],
  [/\b(?:ethereum|eth)\b/i,                  { type: 'logo', url: `${W}/6/6f/Ethereum-icon-purple.svg/200px-Ethereum-icon-purple.svg.png`, label: 'ETH', bg: '#627EEA' }],
  [/\bcrypto(?:currency)?\b/i,               { type: 'logo', url: `${W}/4/46/Bitcoin.svg/200px-Bitcoin.svg.png`, label: 'CRYPTO', bg: '#F7931A' }],
  [/\btesla\b/i,                             { type: 'logo', url: `${W}/b/bd/Tesla_Motors.svg/200px-Tesla_Motors.svg.png`, label: 'TESLA', bg: '#CC0000' }],
  [/\bspacex\b/i,                            { type: 'logo', url: `${W}/d/de/SpaceX-Logo.svg/200px-SpaceX-Logo.svg.png`, label: 'SPACEX', bg: '#111827' }],
  [/\bnvidia\b/i,                            { type: 'logo', url: `${W}/2/21/Nvidia_logo.svg/200px-Nvidia_logo.svg.png`, label: 'NVIDIA', bg: '#76B900' }],
  [/\bsamsung\b/i,                           { type: 'logo', url: `${W}/2/24/Samsung_Logo.svg/200px-Samsung_Logo.svg.png`, label: 'SAMSUNG', bg: '#1428A0' }],
  [/\bboeing\b/i,                            { type: 'logo', url: `${W}/4/4f/Boeing_full_logo.svg/200px-Boeing_full_logo.svg.png`, label: 'BOEING', bg: '#0033A0' }],
  [/\bhuawei\b/i,                            { type: 'logo', url: `${W}/e/e8/Huawei_Logo.svg/200px-Huawei_Logo.svg.png`, label: 'HUAWEI', bg: '#CF0A2C' }],
  [/\bapple\b/i,                             { type: 'logo', url: `${W}/f/fa/Apple_logo_black.svg/200px-Apple_logo_black.svg.png`, label: 'APPLE', bg: '#555' }],
  [/\bgoogle\b|deepmind/i,                   { type: 'logo', url: `${W}/2/2f/Google_2015_logo.svg/200px-Google_2015_logo.svg.png`, label: 'GOOGLE', bg: '#4285F4' }],
  [/\bopenai\b|chatgpt/i,                    { type: 'logo', url: `${W}/4/4d/OpenAI_Logo.svg/200px-OpenAI_Logo.svg.png`, label: 'OPENAI', bg: '#000' }],
  [/\bneuralink\b|brain.computer/i,           { type: 'logo', url: `${W}/d/de/SpaceX-Logo.svg/200px-SpaceX-Logo.svg.png`, label: 'NEURALINK', bg: '#111827' }],
  // Finance
  [/\bgoldman.sachs\b/i,                     { type: 'logo', url: `${W}/6/61/Goldman_Sachs.svg/200px-Goldman_Sachs.svg.png`, label: 'GOLDMAN', bg: '#6F9FD8' }],
  [/\bjpmorgan\b|jp\s?morgan/i,              { type: 'logo', url: `${W}/a/af/J.P._Morgan_Logo_2008_1.svg/200px-J.P._Morgan_Logo_2008_1.svg.png`, label: 'JPMORGAN', bg: '#003A70' }],
  [/\bblackrock\b/i,                         { type: 'logo', url: `${W}/5/57/BlackRock-Logo.svg/200px-BlackRock-Logo.svg.png`, label: 'BLACKROCK', bg: '#000' }],
  // Pharma
  [/\bpfizer\b/i,                            { type: 'logo', url: `${W}/8/8b/Pfizer_%282021%29.svg/200px-Pfizer_%282021%29.svg.png`, label: 'PFIZER', bg: '#0093D0' }],
  [/\bmoderna\b/i,                            { type: 'logo', url: `${W}/5/55/Moderna_logo.svg/200px-Moderna_logo.svg.png`, label: 'MODERNA', bg: '#00A1DF' }],
  // International orgs
  [/\bimf\b/i,                               { type: 'logo', url: `${W}/3/3e/IMF-Seal_ENG_RGB.svg/200px-IMF-Seal_ENG_RGB.svg.png`, label: 'IMF', bg: '#002F6C' }],
  [/\bworld bank\b/i,                        { type: 'logo', url: `${W}/3/3e/IMF-Seal_ENG_RGB.svg/200px-IMF-Seal_ENG_RGB.svg.png`, label: 'WORLD BANK', bg: '#002F6C' }],
  [/\bwto\b|world trade org/i,               { type: 'logo', url: `${W}/e/ee/UN_emblem_blue.svg/200px-UN_emblem_blue.svg.png`, label: 'WTO', bg: '#009EDB' }],
  [/\b(?:united nations|un\b)/i,             { type: 'logo', url: `${W}/e/ee/UN_emblem_blue.svg/200px-UN_emblem_blue.svg.png`, label: 'UN', bg: '#009EDB' }],
  [/\bunicef\b/i,                            { type: 'logo', url: `${W}/e/ee/UN_emblem_blue.svg/200px-UN_emblem_blue.svg.png`, label: 'UNICEF', bg: '#009EDB' }],
  [/\bunesco\b/i,                            { type: 'logo', url: `${W}/e/ee/UN_emblem_blue.svg/200px-UN_emblem_blue.svg.png`, label: 'UNESCO', bg: '#009EDB' }],
  [/\bunifil\b/i,                            { type: 'logo', url: `${W}/e/ee/UN_emblem_blue.svg/200px-UN_emblem_blue.svg.png`, label: 'UNIFIL', bg: '#009EDB' }],
  [/\bicc\b|international criminal court/i,  { type: 'logo', url: `${W}/e/ee/UN_emblem_blue.svg/200px-UN_emblem_blue.svg.png`, label: 'ICC', bg: '#002F6C' }],
  [/\bfed\b|federal reserve/i,               { type: 'logo', url: `${W}/1/1a/Seal_of_the_United_States_Federal_Reserve_System.svg/200px-Seal_of_the_United_States_Federal_Reserve_System.svg.png`, label: 'FED', bg: '#002E5F' }],
  [/\bopec\b/i,                              { type: 'logo', url: `${W}/d/d1/Flag_of_OPEC.svg/200px-Flag_of_OPEC.svg.png`, label: 'OPEC', bg: '#0072BC' }],
  [/\bWHO\b|world health/i,                  { type: 'logo', url: `${W}/c/c2/WHO_logo.svg/200px-WHO_logo.svg.png`, label: 'WHO', bg: '#009CDE' }],
  [/\bnato\b/i,                              { type: 'logo', url: `${W}/5/55/NATO_OTAN_landscape_logo.svg/200px-NATO_OTAN_landscape_logo.svg.png`, label: 'NATO', bg: '#003399' }],
  [/\bfifa\b|world cup/i,                    { type: 'logo', url: `${W}/a/aa/FIFA_logo_without_slogan.svg/200px-FIFA_logo_without_slogan.svg.png`, label: 'FIFA', bg: '#326295' }],
  [/\bnba\b/i,                               { type: 'logo', url: `${WE}/0/03/National_Basketball_Association_logo.svg/200px-National_Basketball_Association_logo.svg.png`, label: 'NBA', bg: '#1D428A' }],
  [/\bnfl\b/i,                               { type: 'logo', url: `${WE}/a/a2/National_Football_League_logo.svg/200px-National_Football_League_logo.svg.png`, label: 'NFL', bg: '#013369' }],
  [/\bolympic/i,                             { type: 'logo', url: `${W}/5/5c/Olympic_rings_without_rims.svg/200px-Olympic_rings_without_rims.svg.png`, label: 'OLYMPICS', bg: '#0085C7' }],
  [/\bpremier league\b/i,                    { type: 'logo', url: `${WE}/f/f2/Premier_League_Logo.svg/200px-Premier_League_Logo.svg.png`, label: 'PREMIER LEAGUE', bg: '#3D195B' }],
  [/\bhezbollah\b|nasrallah/i,               { type: 'logo', url: `${WE}/8/8f/Logo_of_the_Hezbollah.svg/200px-Logo_of_the_Hezbollah.svg.png`, label: 'HEZBOLLAH', bg: '#F5C518' }],
  [/\bbrics\b/i,                             { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'BRICS', bg: '#1D4ED8' }],
  [/\bred cross\b/i,                         { type: 'logo', url: `${W}/b/b2/Flag_of_the_Red_Cross.svg/200px-Flag_of_the_Red_Cross.svg.png`, label: 'RED CROSS', bg: '#FFF' }],
  [/\bartemis\b|moon mission/i,              { type: 'logo', url: `${W}/d/de/SpaceX-Logo.svg/200px-SpaceX-Logo.svg.png`, label: 'ARTEMIS', bg: '#111827' }],
  [/\bsuez\b/i,                              { type: 'photo', url: `${W}/b/b6/Hafen_von_Beirut.jpg/200px-Hafen_von_Beirut.jpg`, label: 'SUEZ', bg: '#0369A1' }],
  [/\bneom\b/i,                              { type: 'flag', code: 'sa', bg: '#15803D' }],
  [/\bkafala\b/i,                            { type: 'photo', url: `${W}/2/2c/HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg/200px-HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg`, label: 'KAFALA', bg: '#4338CA' }],
  [/\b(?:arab league|arab spring)\b/i,       { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'ARAB WORLD', bg: '#15803D' }],
]

/* ─── Topics (real images, NOT generic icons) ─── */

const TOPIC_RULES: [RegExp, CardIcon][] = [
  [/\bai\b|artificial intelligence/i,     { type: 'logo', url: `${W}/4/4d/OpenAI_Logo.svg/200px-OpenAI_Logo.svg.png`, label: 'AI', bg: '#000' }],
  [/social media/i,                       { type: 'logo', url: `${WE}/a/a9/TikTok_logo.svg/200px-TikTok_logo.svg.png`, label: 'SOCIAL MEDIA', bg: '#010101' }],
  [/\bnuclear\b/i,                        { type: 'photo', url: `${W}/0/0f/W87_MIRV.jpg/200px-W87_MIRV.jpg`, label: 'NUCLEAR', bg: '#A16207' }],
  [/\b(?:inflation|cpi)\b/i,              { type: 'photo', url: `${W}/0/00/USDnotesNew.png/200px-USDnotesNew.png`, label: 'INFLATION', bg: '#047857' }],
  [/\b(?:oil|opec)\b|energy price/i,      { type: 'logo', url: `${W}/d/d1/Flag_of_OPEC.svg/200px-Flag_of_OPEC.svg.png`, label: 'OIL', bg: '#0072BC' }],
  [/\b(?:climate|carbon|emission|warming|temperature)\b/i, { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'CLIMATE', bg: '#15803D' }],
  [/\b(?:bank|deposit|savings|banque|dollariz)\b/i, { type: 'photo', url: `${W}/0/00/USDnotesNew.png/200px-USDnotesNew.png`, label: 'BANKING', bg: '#047857' }],
  [/\bcurrency|lira\b/i,                  { type: 'photo', url: `${W}/0/00/USDnotesNew.png/200px-USDnotesNew.png`, label: 'CURRENCY', bg: '#047857' }],
  [/interest rate/i,                      { type: 'logo', url: `${W}/1/1a/Seal_of_the_United_States_Federal_Reserve_System.svg/200px-Seal_of_the_United_States_Federal_Reserve_System.svg.png`, label: 'FED', bg: '#002E5F' }],
  [/\btelecom|5g|internet\b/i,            { type: 'photo', url: `${W}/4/40/Erdfunkstelle_Raisting_2.jpg/200px-Erdfunkstelle_Raisting_2.jpg`, label: 'TELECOM', bg: '#0369A1' }],
  [/\b(?:university|degree|education|school)\b/i, { type: 'photo', url: `${W}/8/86/Mathematics_lecture_at_the_Helsinki_University_of_Technology.jpg/200px-Mathematics_lecture_at_the_Helsinki_University_of_Technology.jpg`, label: 'EDUCATION', bg: '#7C3AED' }],
  [/remote work|hybrid work/i,            { type: 'photo', url: `${W}/8/86/Mathematics_lecture_at_the_Helsinki_University_of_Technology.jpg/200px-Mathematics_lecture_at_the_Helsinki_University_of_Technology.jpg`, label: 'WORK', bg: '#0369A1' }],
  [/mental health/i,                      { type: 'photo', url: `${W}/0/0c/Psi_mental_health_symbol.png/200px-Psi_mental_health_symbol.png`, label: 'MENTAL HEALTH', bg: '#BE185D' }],
  [/\b(?:housing|rent|mortgage)\b/i,      { type: 'photo', url: `${W}/0/00/USDnotesNew.png/200px-USDnotesNew.png`, label: 'HOUSING', bg: '#EA580C' }],
  [/water crisis|drought/i,               { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'WATER', bg: '#0369A1' }],
  [/\bport\b|maritime|shipping|beirut port/i, { type: 'photo', url: `${W}/b/b6/Hafen_von_Beirut.jpg/200px-Hafen_von_Beirut.jpg`, label: 'PORT', bg: '#0369A1' }],
  [/\b(?:health\s?care|hospital)\b/i,     { type: 'photo', url: `${W}/8/88/Hospital-de-Bellvitge.jpg/200px-Hospital-de-Bellvitge.jpg`, label: 'HEALTHCARE', bg: '#DC2626' }],
  [/\b(?:judiciary|court)\b/i,            { type: 'photo', url: `${W}/2/2c/HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg/200px-HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg`, label: 'JUDICIARY', bg: '#4338CA' }],
  [/\b(?:election|voting|ballot)\b/i,     { type: 'flag', code: 'lb', bg: '#DC2626' }],
  [/\b(?:refugee|migration)\b/i,          { type: 'flag', code: 'sy', bg: '#DC2626' }],
  [/\bdiaspora\b/i,                       { type: 'flag', code: 'lb', bg: '#DC2626' }],
  [/\b(?:ceasefire|peace)\b/i,            { type: 'logo', url: `${W}/e/ee/UN_emblem_blue.svg/200px-UN_emblem_blue.svg.png`, label: 'PEACE', bg: '#009EDB' }],
  [/\b(?:corruption|anti.corruption)\b/i, { type: 'photo', url: `${W}/2/2c/HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg/200px-HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg`, label: 'JUSTICE', bg: '#4338CA' }],
  [/\b(?:governance|municipal|decentraliz)\b/i, { type: 'flag', code: 'lb', bg: '#DC2626' }],
  [/\btariff/i,                           { type: 'photo', url: `${W}/0/00/USDnotesNew.png/200px-USDnotesNew.png`, label: 'TARIFF', bg: '#EA580C' }],
  [/brain drain|youth.*(?:leave|emigrat)/i, { type: 'flag', code: 'lb', bg: '#DC2626' }],
  [/\b(?:electricity|power grid)\b|energy reform/i, { type: 'photo', url: `${W}/4/40/Erdfunkstelle_Raisting_2.jpg/200px-Erdfunkstelle_Raisting_2.jpg`, label: 'ENERGY', bg: '#A16207' }],
  [/\b(?:democracy|democratic|authoritarian|populis)\b/i, { type: 'photo', url: `${W}/2/2c/HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg/200px-HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg`, label: 'DEMOCRACY', bg: '#4338CA' }],
  [/\b(?:quantum|quantum computing)\b/i,     { type: 'logo', url: `${W}/2/2f/Google_2015_logo.svg/200px-Google_2015_logo.svg.png`, label: 'QUANTUM', bg: '#4285F4' }],
  [/\bblockchain\b|web3\b/i,                 { type: 'logo', url: `${W}/4/46/Bitcoin.svg/200px-Bitcoin.svg.png`, label: 'BLOCKCHAIN', bg: '#F7931A' }],
  [/\b(?:deforest|rainforest|amazon.*forest)\b/i, { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'FORESTS', bg: '#15803D' }],
  [/\b(?:solar|renewable|wind power|ev\b|electric vehicle)\b/i, { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'GREEN ENERGY', bg: '#15803D' }],
  [/\b(?:recession|gdp|stock market|bubble)\b/i, { type: 'photo', url: `${W}/0/00/USDnotesNew.png/200px-USDnotesNew.png`, label: 'MARKETS', bg: '#047857' }],
  [/\b(?:dollar|reserve currency|de.?dollar)\b/i, { type: 'photo', url: `${W}/0/00/USDnotesNew.png/200px-USDnotesNew.png`, label: 'USD', bg: '#047857' }],
  [/\b(?:space|mars|moon)\b/i,               { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'SPACE', bg: '#111827' }],
  [/\b(?:immigration|migrant|asylum|border)\b/i, { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'MIGRATION', bg: '#7C3AED' }],
  [/\b(?:cyber|hack|ransomware)\b/i,         { type: 'photo', url: `${W}/4/40/Erdfunkstelle_Raisting_2.jpg/200px-Erdfunkstelle_Raisting_2.jpg`, label: 'CYBER', bg: '#0369A1' }],
  [/\b(?:drone|autonomous weapon)\b/i,       { type: 'photo', url: `${W}/0/0f/W87_MIRV.jpg/200px-W87_MIRV.jpg`, label: 'DEFENSE', bg: '#A16207' }],
  [/\b(?:abortion|reproductive)\b/i,         { type: 'photo', url: `${W}/8/88/Hospital-de-Bellvitge.jpg/200px-Hospital-de-Bellvitge.jpg`, label: 'HEALTH', bg: '#DC2626' }],
  [/\b(?:gun|firearm|second amendment)\b/i,  { type: 'flag', code: 'us', bg: '#1D4ED8' }],
  [/\b(?:metaverse|spatial computing|VR|AR glasses)\b/i, { type: 'logo', url: `${W}/7/7b/Meta_Platforms_Inc._logo.svg/200px-Meta_Platforms_Inc._logo.svg.png`, label: 'META', bg: '#0668E1' }],
  [/\b(?:streaming|disney\+?|hulu)\b/i,      { type: 'logo', url: `${W}/0/08/Netflix_2015_logo.svg/200px-Netflix_2015_logo.svg.png`, label: 'STREAMING', bg: '#E50914' }],
  [/\b(?:self.driving|waymo|autonomous car)\b/i, { type: 'logo', url: `${W}/b/bd/Tesla_Motors.svg/200px-Tesla_Motors.svg.png`, label: 'SELF-DRIVING', bg: '#CC0000' }],
  [/\b(?:deepfake|synthetic media|AI.generated)\b/i, { type: 'logo', url: `${W}/4/4d/OpenAI_Logo.svg/200px-OpenAI_Logo.svg.png`, label: 'DEEPFAKES', bg: '#000' }],
  [/\b(?:esport|gaming)\b/i,                 { type: 'logo', url: `${W}/5/5c/Olympic_rings_without_rims.svg/200px-Olympic_rings_without_rims.svg.png`, label: 'ESPORTS', bg: '#0085C7' }],
  [/\b(?:3d print|additive manufactur)\b/i,  { type: 'photo', url: `${W}/4/40/Erdfunkstelle_Raisting_2.jpg/200px-Erdfunkstelle_Raisting_2.jpg`, label: '3D PRINTING', bg: '#0369A1' }],
  [/\b(?:fusion|nuclear energy)\b/i,         { type: 'photo', url: `${W}/0/0f/W87_MIRV.jpg/200px-W87_MIRV.jpg`, label: 'FUSION', bg: '#A16207' }],
  [/\b(?:birth rate|fertility|populat)\b/i,  { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'DEMOGRAPHICS', bg: '#7C3AED' }],
  [/\b(?:loneliness|mental|suicide|burnout)\b/i, { type: 'photo', url: `${W}/0/0c/Psi_mental_health_symbol.png/200px-Psi_mental_health_symbol.png`, label: 'WELL-BEING', bg: '#BE185D' }],
  [/\b(?:cancel culture|free speech|censor)\b/i, { type: 'photo', url: `${W}/2/2c/HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg/200px-HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg`, label: 'FREE SPEECH', bg: '#4338CA' }],
  [/\b(?:lab.grown|cultured meat)\b/i,       { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'FOOD TECH', bg: '#15803D' }],
  [/\b(?:four.day|work week|right to disconnect)\b/i, { type: 'photo', url: `${W}/8/86/Mathematics_lecture_at_the_Helsinki_University_of_Technology.jpg/200px-Mathematics_lecture_at_the_Helsinki_University_of_Technology.jpg`, label: 'WORK', bg: '#7C3AED' }],
  [/\b(?:inheritance|wealth tax|billionaire)\b/i, { type: 'photo', url: `${W}/0/00/USDnotesNew.png/200px-USDnotesNew.png`, label: 'TAX', bg: '#047857' }],
  [/\b(?:plastic|pollution|ocean)\b/i,       { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'POLLUTION', bg: '#15803D' }],
  [/\b(?:geoengineering|carbon capture)\b/i, { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'CLIMATE TECH', bg: '#15803D' }],
  [/\b(?:water war|water scarcity|desalinat)\b/i, { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'WATER', bg: '#0369A1' }],
  [/\b(?:antibiotic|superbug|pandemic)\b/i,  { type: 'photo', url: `${W}/8/88/Hospital-de-Bellvitge.jpg/200px-Hospital-de-Bellvitge.jpg`, label: 'HEALTH', bg: '#DC2626' }],
  [/\b(?:whistle.?blow|transparency)\b/i,    { type: 'photo', url: `${W}/2/2c/HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg/200px-HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg`, label: 'OVERSIGHT', bg: '#4338CA' }],
  [/\b(?:high.speed rail|metro|transit)\b/i, { type: 'photo', url: `${W}/4/40/Erdfunkstelle_Raisting_2.jpg/200px-Erdfunkstelle_Raisting_2.jpg`, label: 'TRANSPORT', bg: '#EA580C' }],
  [/\b(?:smart cit|urban|infrastructure)\b/i, { type: 'photo', url: `${W}/4/40/Erdfunkstelle_Raisting_2.jpg/200px-Erdfunkstelle_Raisting_2.jpg`, label: 'CITIES', bg: '#EA580C' }],
  [/\b(?:litani|bekaa|agriculture)\b/i,      { type: 'flag', code: 'lb', bg: '#DC2626' }],
  [/\b(?:confessional|sectarian)\b/i,        { type: 'flag', code: 'lb', bg: '#DC2626' }],
  [/\b(?:electoral college|ranked.choice)\b/i, { type: 'flag', code: 'us', bg: '#1D4ED8' }],
  [/\b(?:globali[sz]ation|trade war|nearshoring)\b/i, { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'TRADE', bg: '#047857' }],
  [/\b(?:student loan|tuition|college)\b/i,  { type: 'photo', url: `${W}/8/86/Mathematics_lecture_at_the_Helsinki_University_of_Technology.jpg/200px-Mathematics_lecture_at_the_Helsinki_University_of_Technology.jpg`, label: 'EDUCATION', bg: '#7C3AED' }],
  [/\b(?:gambling|casino)\b/i,               { type: 'photo', url: `${W}/0/00/USDnotesNew.png/200px-USDnotesNew.png`, label: 'GAMBLING', bg: '#A16207' }],
  [/\b(?:minimum wage|gig economy|worker)\b/i, { type: 'photo', url: `${W}/0/00/USDnotesNew.png/200px-USDnotesNew.png`, label: 'LABOR', bg: '#047857' }],
  [/\b(?:fast fashion|textile)\b/i,          { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'FASHION', bg: '#BE185D' }],
  [/\b(?:term limit|age limit)\b/i,          { type: 'photo', url: `${W}/2/2c/HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg/200px-HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg`, label: 'REFORM', bg: '#4338CA' }],
]

/* ─── Countries (real flags) ─── */

const FLAG_RULES: [RegExp, CardIcon][] = [
  [/\b(?:lebanon|lebanese|beirut|ogero)\b/i, { type: 'flag', code: 'lb', bg: '#DC2626' }],
  [/\biran(?:ian)?\b/i, { type: 'flag', code: 'ir', bg: '#15803D' }],
  [/\b(?:saudi|riyadh)\b|vision 2030/i, { type: 'flag', code: 'sa', bg: '#15803D' }],
  [/\b(?:china|chinese|beijing)\b/i, { type: 'flag', code: 'cn', bg: '#DC2626' }],
  [/\b(?:russia|russian|moscow|kremlin)\b/i, { type: 'flag', code: 'ru', bg: '#1D4ED8' }],
  [/\b(?:ukraine|ukrainian|kyiv)\b/i, { type: 'flag', code: 'ua', bg: '#1D4ED8' }],
  [/\b(?:israel|israeli|idf)\b/i, { type: 'flag', code: 'il', bg: '#1D4ED8' }],
  [/\b(?:palestine|palestinian|gaza|hamas)\b/i, { type: 'flag', code: 'ps', bg: '#15803D' }],
  [/\b(?:syria|syrian|damascus|assad)\b/i, { type: 'flag', code: 'sy', bg: '#DC2626' }],
  [/\b(?:gulf states?|uae|dubai|abu dhabi|emirates|emirati)\b/i, { type: 'flag', code: 'ae', bg: '#DC2626' }],
  [/\b(?:turkey|turkish|ankara|istanbul)\b/i, { type: 'flag', code: 'tr', bg: '#DC2626' }],
  [/\b(?:egypt|egyptian|cairo|sisi)\b/i, { type: 'flag', code: 'eg', bg: '#111827' }],
  [/\b(?:japan|japanese|tokyo)\b/i, { type: 'flag', code: 'jp', bg: '#DC2626' }],
  [/\b(?:india|indian|delhi|mumbai)\b/i, { type: 'flag', code: 'in', bg: '#EA580C' }],
  [/\beu\b|european union/i, { type: 'flag', code: 'eu', bg: '#1D4ED8' }],
  [/\b(?:united states|america|american|u\.?s\.?)\b|us election/i, { type: 'flag', code: 'us', bg: '#1D4ED8' }],
  [/\b(?:white house|congress(?:ional)?)\b/i, { type: 'flag', code: 'us', bg: '#1D4ED8' }],
  [/\b(?:uk|britain|british|london|england)\b/i, { type: 'flag', code: 'gb', bg: '#1D4ED8' }],
  [/\b(?:france|french|paris)\b/i, { type: 'flag', code: 'fr', bg: '#1D4ED8' }],
  [/\b(?:germany|german|berlin)\b/i, { type: 'flag', code: 'de', bg: '#111827' }],
  [/\b(?:iraq|iraqi|baghdad)\b/i, { type: 'flag', code: 'iq', bg: '#DC2626' }],
  [/\b(?:jordan|jordanian|amman)\b/i, { type: 'flag', code: 'jo', bg: '#15803D' }],
  [/\b(?:qatar|doha)\b/i, { type: 'flag', code: 'qa', bg: '#7C3AED' }],
  [/\b(?:kuwait|kuwaiti)\b/i, { type: 'flag', code: 'kw', bg: '#15803D' }],
  [/\b(?:north korea|pyongyang|kim jong)\b/i, { type: 'flag', code: 'kp', bg: '#DC2626' }],
  [/\b(?:south korea|korean|seoul)\b/i, { type: 'flag', code: 'kr', bg: '#1D4ED8' }],
  [/\b(?:brazil|brazilian)\b/i, { type: 'flag', code: 'br', bg: '#15803D' }],
  [/\b(?:mexico|mexican)\b/i, { type: 'flag', code: 'mx', bg: '#15803D' }],
  [/\b(?:canada|canadian|ottawa|toronto)\b/i, { type: 'flag', code: 'ca', bg: '#DC2626' }],
  [/\b(?:australia|australian)\b/i, { type: 'flag', code: 'au', bg: '#1D4ED8' }],
  [/\b(?:scotland|scottish)\b/i, { type: 'flag', code: 'gb-sct', bg: '#1D4ED8' }],
  [/\b(?:oman|omani|muscat)\b/i, { type: 'flag', code: 'om', bg: '#DC2626' }],
  [/\b(?:yemen|yemeni|houthi)\b/i, { type: 'flag', code: 'ye', bg: '#DC2626' }],
  [/\b(?:ethiopia|ethiopian|addis)\b/i, { type: 'flag', code: 'et', bg: '#15803D' }],
  [/\b(?:venezuela|venezuelan|maduro)\b/i, { type: 'flag', code: 've', bg: '#A16207' }],
  [/\b(?:argentina|argentine|buenos aires)\b/i, { type: 'flag', code: 'ar', bg: '#1D4ED8' }],
  [/\b(?:nigeria|nigerian|lagos|abuja)\b/i, { type: 'flag', code: 'ng', bg: '#15803D' }],
  [/\b(?:south africa|south african|johannesburg|cape town)\b/i, { type: 'flag', code: 'za', bg: '#15803D' }],
  [/\b(?:pakistan|pakistani|islamabad|karachi)\b/i, { type: 'flag', code: 'pk', bg: '#15803D' }],
  [/\b(?:indonesia|indonesian|jakarta)\b/i, { type: 'flag', code: 'id', bg: '#DC2626' }],
  [/\b(?:taiwan|taiwanese|taipei)\b/i, { type: 'flag', code: 'tw', bg: '#DC2626' }],
  [/\b(?:switzerland|swiss|zurich|geneva)\b/i, { type: 'flag', code: 'ch', bg: '#DC2626' }],
  [/\b(?:sahel|mali|niger|burkina)\b/i, { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'SAHEL', bg: '#A16207' }],
  [/\b(?:africa|african)\b/i, { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'AFRICA', bg: '#15803D' }],
  [/\b(?:latin america|south america)\b/i, { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'LATAM', bg: '#15803D' }],
  [/\b(?:strait of hormuz|persian gulf)\b/i, { type: 'flag', code: 'ir', bg: '#15803D' }],
  [/\b(?:panama|canal)\b/i, { type: 'photo', url: `${W}/b/b6/Hafen_von_Beirut.jpg/200px-Hafen_von_Beirut.jpg`, label: 'SHIPPING', bg: '#0369A1' }],
  [/\b(?:arctic|polar)\b/i, { type: 'photo', url: `${W}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`, label: 'ARCTIC', bg: '#0369A1' }],
  [/\b(?:morocco|moroccan)\b/i, { type: 'flag', code: 'ma', bg: '#DC2626' }],
]

export function getTopicIcon(topic: string, category: string): CardIcon {
  for (const [re, icon] of PERSON_RULES) if (re.test(topic)) return icon
  for (const [re, icon] of LOGO_RULES) if (re.test(topic)) return icon
  for (const [re, icon] of TOPIC_RULES) if (re.test(topic)) return icon
  for (const [re, icon] of FLAG_RULES) if (re.test(topic)) return icon
  const cat = getCategoryInfo(category)
  return { type: 'icon', Icon: cat.Icon, bg: cat.bg }
}

export function TopicIconBox({
  icon,
  category,
  size = 36,
}: {
  icon: CardIcon
  category: string
  size?: number
}) {
  const [imgError, setImgError] = useState(false)
  const onError = useCallback(() => setImgError(true), [])
  const catInfo = getCategoryInfo(category)
  const iconSize = Math.round(size * 0.5)

  if ((icon.type === 'photo' || icon.type === 'flag' || icon.type === 'logo') && imgError) {
    return (
      <div
        className="rounded-lg shrink-0 overflow-hidden flex items-center justify-center"
        style={{ width: size, height: size, backgroundColor: catInfo.bg }}
      >
        <catInfo.Icon className="text-white" style={{ width: iconSize, height: iconSize }} strokeWidth={2} />
      </div>
    )
  }

  if (icon.type === 'photo') {
    return (
      <div
        className="rounded-lg shrink-0 overflow-hidden"
        style={{ width: size, height: size, backgroundColor: icon.bg }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={icon.url}
          alt={icon.label}
          className="h-full w-full object-cover object-center"
          onError={onError}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      </div>
    )
  }

  if (icon.type === 'logo') {
    return (
      <div
        className="rounded-lg shrink-0 flex items-center justify-center overflow-hidden"
        style={{ width: size, height: size, backgroundColor: '#fff', border: '1px solid #E5E7EB' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={icon.url}
          alt={icon.label}
          style={{
            width: '70%',
            height: '70%',
            objectFit: 'contain',
            objectPosition: 'center',
          }}
          onError={onError}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      </div>
    )
  }

  if (icon.type === 'flag') {
    return (
      <div
        className="rounded-lg shrink-0 flex items-center justify-center overflow-hidden"
        style={{ width: size, height: size, backgroundColor: '#f0f0f0' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`https://flagcdn.com/${icon.code}.svg`}
          alt=""
          style={{
            width: '80%',
            height: '80%',
            objectFit: 'contain',
            objectPosition: 'center',
            borderRadius: 2,
          }}
          onError={onError}
          loading="lazy"
        />
      </div>
    )
  }

  const { Icon, bg } = icon
  return (
    <div
      className="rounded-lg shrink-0 overflow-hidden flex items-center justify-center"
      style={{ width: size, height: size, backgroundColor: bg }}
    >
      <Icon className="text-white" style={{ width: iconSize, height: iconSize }} strokeWidth={2} />
    </div>
  )
}
