/**
 * Comprehensive Wikipedia image library.
 * All URLs are from Wikimedia Commons / English Wikipedia thumbnails.
 * The TopicIcon system uses these via LOGO_RULES and TOPIC_RULES.
 *
 * Pattern: https://upload.wikimedia.org/wikipedia/{commons|en}/thumb/{path}/{size}px-{filename}
 */

const C = 'https://upload.wikimedia.org/wikipedia/commons/thumb'
const E = 'https://upload.wikimedia.org/wikipedia/en/thumb'

// ─── People (official portraits) ───
export const PEOPLE = {
  trump:      `${C}/5/56/Donald_Trump_official_portrait.jpg/200px-Donald_Trump_official_portrait.jpg`,
  biden:      `${C}/6/68/Joe_Biden_presidential_portrait.jpg/200px-Joe_Biden_presidential_portrait.jpg`,
  obama:      `${C}/8/8d/President_Barack_Obama.jpg/200px-President_Barack_Obama.jpg`,
  elonMusk:   `${C}/3/34/Elon_Musk_Royal_Society_%28crop2%29.jpg/200px-Elon_Musk_Royal_Society_%28crop2%29.jpg`,
  putin:      `${C}/5/57/%D0%92%D0%BB%D0%B0%D0%B4%D0%B8%D0%BC%D0%B8%D1%80_%D0%9F%D1%83%D1%82%D0%B8%D0%BD_%2808-03-2024%29_%28cropped%29_%28higher_res%29.jpg/200px-%D0%92%D0%BB%D0%B0%D0%B4%D0%B8%D0%BC%D0%B8%D1%80_%D0%9F%D1%83%D1%82%D0%B8%D0%BD_%2808-03-2024%29_%28cropped%29_%28higher_res%29.jpg`,
  zelensky:   `${C}/d/d3/Volodymyr_Zelensky_2022_official_portrait_%28cropped%29.jpg/200px-Volodymyr_Zelensky_2022_official_portrait_%28cropped%29.jpg`,
  netanyahu:  `${C}/7/74/Benjamin_Netanyahu%2C_February_2023.jpg/200px-Benjamin_Netanyahu%2C_February_2023.jpg`,
  xiJinping:  `${C}/3/32/Xi_Jinping_2019.jpg/200px-Xi_Jinping_2019.jpg`,
  macron:     `${C}/f/f4/Emmanuel_Macron_in_2019.jpg/200px-Emmanuel_Macron_in_2019.jpg`,
  modi:       `${C}/5/5f/The_official_portrait_of_Shri_Narendra_Modi%2C_the_Prime_Minister_of_the_Republic_of_India.jpg/200px-The_official_portrait_of_Shri_Narendra_Modi%2C_the_Prime_Minister_of_the_Republic_of_India.jpg`,
  erdogan:    `${C}/b/ba/Turkish_President_Recep_Tayyip_Erdo%C4%9Fan_in_January_2024_%28cropped%29.jpg/200px-Turkish_President_Recep_Tayyip_Erdo%C4%9Fan_in_January_2024_%28cropped%29.jpg`,
  mbs:        `${C}/c/c9/%D8%A7%D9%84%D8%B5%D9%88%D8%B1%D8%A9_%D8%A7%D9%84%D8%B1%D8%B3%D9%85%D9%8A%D8%A9_%D9%84%D9%84%D8%A3%D9%85%D9%8A%D8%B1_%D9%85%D8%AD%D9%85%D8%AF_%D8%A8%D9%86_%D8%B3%D9%84%D9%85%D8%A7%D9%86_%D8%A8%D9%86_%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D8%B9%D8%B2%D9%8A%D8%B2_%D8%A2%D9%84_%D8%B3%D8%B9%D9%88%D8%AF_%28%D9%85%D9%82%D8%B5%D9%88%D8%B5%D8%A9%29.jpg/200px-%D8%A7%D9%84%D8%B5%D9%88%D8%B1%D8%A9_%D8%A7%D9%84%D8%B1%D8%B3%D9%85%D9%8A%D8%A9_%D9%84%D9%84%D8%A3%D9%85%D9%8A%D8%B1_%D9%85%D8%AD%D9%85%D8%AF_%D8%A8%D9%86_%D8%B3%D9%84%D9%85%D8%A7%D9%86_%D8%A8%D9%86_%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D8%B9%D8%B2%D9%8A%D8%B2_%D8%A2%D9%84_%D8%B3%D8%B9%D9%88%D8%AF_%28%D9%85%D9%82%D8%B5%D9%88%D8%B5%D8%A9%29.jpg`,
  hariri:     `${C}/f/fb/Mr_Saad_HARIRI_-_Brussels_conference_%28cropped_2%29.jpg/200px-Mr_Saad_HARIRI_-_Brussels_conference_%28cropped_2%29.jpg`,
} as const

// ─── Tech companies & platforms ───
export const TECH = {
  tiktok:     `${E}/a/a9/TikTok_logo.svg/200px-TikTok_logo.svg.png`,
  instagram:  `${C}/e/e7/Instagram_logo_2016.svg/200px-Instagram_logo_2016.svg.png`,
  openai:     `${C}/4/4d/OpenAI_Logo.svg/200px-OpenAI_Logo.svg.png`,
  tesla:      `${C}/b/bd/Tesla_Motors.svg/200px-Tesla_Motors.svg.png`,
  apple:      `${C}/f/fa/Apple_logo_black.svg/200px-Apple_logo_black.svg.png`,
  google:     `${C}/2/2f/Google_2015_logo.svg/200px-Google_2015_logo.svg.png`,
  spacex:     `${C}/d/de/SpaceX-Logo.svg/200px-SpaceX-Logo.svg.png`,
  netflix:    `${C}/0/08/Netflix_2015_logo.svg/200px-Netflix_2015_logo.svg.png`,
  ethereum:   `${C}/6/6f/Ethereum-icon-purple.svg/200px-Ethereum-icon-purple.svg.png`,
  bitcoin:    `${C}/4/46/Bitcoin.svg/200px-Bitcoin.svg.png`,
} as const

// ─── International orgs ───
export const ORGS = {
  un:         `${C}/e/ee/UN_emblem_blue.svg/200px-UN_emblem_blue.svg.png`,
  who:        `${C}/c/c2/WHO_logo.svg/200px-WHO_logo.svg.png`,
  imf:        `${C}/3/3e/IMF-Seal_ENG_RGB.svg/200px-IMF-Seal_ENG_RGB.svg.png`,
  fed:        `${C}/1/1a/Seal_of_the_United_States_Federal_Reserve_System.svg/200px-Seal_of_the_United_States_Federal_Reserve_System.svg.png`,
  opec:       `${C}/d/d1/Flag_of_OPEC.svg/200px-Flag_of_OPEC.svg.png`,
  nato:       `${C}/5/55/NATO_OTAN_landscape_logo.svg/200px-NATO_OTAN_landscape_logo.svg.png`,
  fifa:       `${C}/a/aa/FIFA_logo_without_slogan.svg/200px-FIFA_logo_without_slogan.svg.png`,
  hezbollah:  `${E}/8/8f/Logo_of_the_Hezbollah.svg/200px-Logo_of_the_Hezbollah.svg.png`,
} as const

// ─── Topic imagery (real photos from Wikipedia) ───
export const TOPICS = {
  nuclear:    `${C}/0/0f/W87_MIRV.jpg/200px-W87_MIRV.jpg`,
  dollar:     `${C}/0/00/USDnotesNew.png/200px-USDnotesNew.png`,
  earth:      `${C}/9/97/The_Earth_seen_from_Apollo_17.jpg/200px-The_Earth_seen_from_Apollo_17.jpg`,
  port:       `${C}/b/b6/Hafen_von_Beirut.jpg/200px-Hafen_von_Beirut.jpg`,
  hospital:   `${C}/8/88/Hospital-de-Bellvitge.jpg/200px-Hospital-de-Bellvitge.jpg`,
  university: `${C}/8/86/Mathematics_lecture_at_the_Helsinki_University_of_Technology.jpg/200px-Mathematics_lecture_at_the_Helsinki_University_of_Technology.jpg`,
  telecom:    `${C}/4/40/Erdfunkstelle_Raisting_2.jpg/200px-Erdfunkstelle_Raisting_2.jpg`,
  justice:    `${C}/2/2c/HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg/200px-HK_Central_Statue_Square_Legislative_Council_Building_n_Themis_s.jpg`,
  psi:        `${C}/0/0c/Psi_mental_health_symbol.png/200px-Psi_mental_health_symbol.png`,
} as const
