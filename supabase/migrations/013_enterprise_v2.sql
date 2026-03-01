-- ============================================================================
-- SAUT Enterprise v2 — Schema upgrades + MITAI seed data
-- Run AFTER 012_enterprise.sql
-- ============================================================================

-- 1. Convert category from enum to TEXT for flexibility
ALTER TABLE polls ALTER COLUMN category TYPE TEXT USING category::TEXT;
DROP TYPE IF EXISTS poll_category;

-- 2. Add color column to monitors
ALTER TABLE monitors ADD COLUMN IF NOT EXISTS color TEXT DEFAULT '#6b7280';

-- 3. Add status column to alert_events
ALTER TABLE alert_events ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';

-- 4. Add clerk_org_id to workspaces (for Clerk organization lookup)
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS clerk_org_id TEXT;
CREATE INDEX IF NOT EXISTS idx_workspaces_clerk_org ON workspaces(clerk_org_id);

-- 5. Create workspace_members table
CREATE TABLE IF NOT EXISTS workspace_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  clerk_user_id TEXT NOT NULL,
  role TEXT DEFAULT 'viewer',
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(workspace_id, clerk_user_id)
);
CREATE INDEX IF NOT EXISTS idx_ws_members_workspace ON workspace_members(workspace_id);
CREATE INDEX IF NOT EXISTS idx_ws_members_user ON workspace_members(clerk_user_id);

-- RLS for workspace_members
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service manage members" ON workspace_members FOR ALL USING (true) WITH CHECK (true);

-- ============================================================================
-- SEED: 8 Lebanese government polls
-- ============================================================================

INSERT INTO polls (id, topic, status, is_live, created_by, tier_required, sources, languages, category, region, community_summary, created_at, updated_at) VALUES
(
  'biometric-id-system-lebanon',
  'Should Lebanon implement a national biometric ID system?',
  'active', true, 'system', 'enterprise',
  '{reddit,x,news,forums}', '{en,ar}', 'Tech', 'Lebanon',
  'Support for digital ID is cautiously positive (62) but deeply split: 41% want it only with an independent data protection law. Privacy advocates are vocal after voter database incidents. Technical experts praise the architecture but question operational security.',
  now() - interval '3 days', now() - interval '1 hour'
),
(
  'trust-institutions-citizen-data',
  'Do you trust Lebanese public institutions to safeguard citizen data?',
  'active', true, 'system', 'enterprise',
  '{reddit,x,news,forums}', '{en,ar}', 'Politics', 'Lebanon',
  'Trust is at a crisis level (28). Only 14% say institutions are improving. 57% express absolute distrust. Information International reports just 11% citizen confidence — lowest since 2006. Diaspora sentiment is even more negative.',
  now() - interval '5 days', now() - interval '2 hours'
),
(
  'imf-conditions-financial-reform',
  'Should Lebanon accept IMF conditions for financial sector reform?',
  'active', true, 'system', 'enterprise',
  '{reddit,x,news,forums}', '{en,ar}', 'Economics', 'Lebanon',
  'A slim majority (47%) supports accepting IMF conditions as the only path to unlocking CEDRE funds and restoring correspondent banking. 31% want selective terms. Critics (22%) frame it as sovereignty loss, but economic desperation is shifting opinion.',
  now() - interval '6 days', now() - interval '3 hours'
),
(
  'electricity-reform-progress',
  'Has the government made real progress on electricity reform?',
  'active', true, 'system', 'enterprise',
  '{reddit,x,news,forums}', '{en,ar}', 'Politics', 'Lebanon',
  'Deep frustration (31). 47% say nothing has changed. Generator costs ($250/mo for 10 amps) and regional disparities (Tripoli gets 2h vs Beirut 6-8h) dominate the conversation. Solar adoption (340% growth in 2025) is the one bright spot.',
  now() - interval '2 days', now() - interval '1 hour'
),
(
  'telecom-privatization-ogero',
  'Should the telecom sector (Ogero, MIC1/MIC2) be privatized?',
  'active', true, 'system', 'enterprise',
  '{x,news,reddit}', '{en,ar}', 'Tech', 'Lebanon',
  'Majority supports change (52% full privatization, 33% partial). Lebanon pays $7.4/GB vs UAE $0.88. Remote workers and developers are the loudest voices. Leaked Ogero memo showing $180M annual deficit fueled recent spike.',
  now() - interval '4 days', now() - interval '2 hours'
),
(
  'judiciary-independence-parties',
  'Is the Lebanese judiciary operating independently from political parties?',
  'active', true, 'system', 'enterprise',
  '{reddit,x,news,forums}', '{en,ar}', 'Politics', 'Lebanon',
  'Extremely negative (19). 65% say judiciary is fully controlled by political blocs. August 4 explosion investigation (1,400 days, no accountability) is the emotional anchor. Recent Judicial Council appointments (8/10 with party affiliations) confirmed fears.',
  now() - interval '7 days', now() - interval '4 hours'
),
(
  'digital-land-registry',
  'Should Lebanon create a unified digital land registry?',
  'active', true, 'system', 'enterprise',
  '{reddit,x,news}', '{en,ar}', 'Tech', 'Lebanon',
  'Strong support (71). Ottoman-era property records and cadastral office corruption drive consensus. MITAI pilot in Metn discovered 340 duplicate registrations. Diaspora families with property disputes are especially vocal.',
  now() - interval '8 days', now() - interval '3 hours'
),
(
  'decentralize-municipal-services',
  'Do you support decentralizing municipal services from Beirut?',
  'active', true, 'system', 'enterprise',
  '{reddit,x,news,forums}', '{en,ar}', 'Politics', 'Lebanon',
  'Moderately positive (58). 44% want full autonomy, 35% partial. The decentralization bill has been revised 7 times since 2014 but never voted on. Regional frustration (Akkar, Saida, Tripoli) with Beirut-centric services is a consistent theme.',
  now() - interval '9 days', now() - interval '5 hours'
)
ON CONFLICT (id) DO UPDATE SET
  topic = EXCLUDED.topic,
  community_summary = EXCLUDED.community_summary,
  updated_at = now();

-- Poll options
INSERT INTO poll_options (poll_id, name, percentage, post_count, delta_24h, keywords, sentiment_score) VALUES
-- biometric-id
('biometric-id-system-lebanon', 'Yes, essential for modern governance', 38, 474, 1.2, '{biometric,digital ID,reform,modernization}', 78),
('biometric-id-system-lebanon', 'Only with an independent data protection law', 41, 511, 0.8, '{privacy,data protection,GDPR,safeguards}', 62),
('biometric-id-system-lebanon', 'No — the government cannot be trusted with biometric data', 21, 262, 1.0, '{surveillance,distrust,security risk}', 22),
-- trust-institutions
('trust-institutions-citizen-data', 'Yes, institutions are improving', 14, 295, -0.5, '{reform,improvement,progress}', 71),
('trust-institutions-citizen-data', 'Only certain agencies — not all', 29, 610, -1.2, '{selective,some agencies,mixed}', 48),
('trust-institutions-citizen-data', 'Absolutely not', 57, 1198, -5.8, '{distrust,corruption,broken,no confidence}', 15),
-- imf
('imf-conditions-financial-reform', 'Yes — we need external accountability', 47, 889, -0.8, '{IMF,accountability,reform,CEDRE}', 68),
('imf-conditions-financial-reform', 'Negotiate specific terms, reject blanket conditions', 31, 586, 0.3, '{negotiate,selective,sovereignty}', 52),
('imf-conditions-financial-reform', 'No — protect national sovereignty', 22, 416, -1.2, '{sovereignty,reject,independence}', 28),
-- electricity
('electricity-reform-progress', 'Yes, noticeable improvement', 19, 649, 0.2, '{improvement,progress,solar}', 74),
('electricity-reform-progress', 'Some progress but far from enough', 34, 1160, -0.5, '{partial,not enough,slow}', 44),
('electricity-reform-progress', 'No — still the same 3 hours of EDL', 47, 1603, -1.0, '{EDL,generator,no change,blackout}', 14),
-- telecom
('telecom-privatization-ogero', 'Yes, full privatization with competition', 52, 513, 0.8, '{privatization,competition,5G}', 72),
('telecom-privatization-ogero', 'Partial privatization with regulatory oversight', 33, 326, 0.4, '{regulation,partial,oversight}', 58),
('telecom-privatization-ogero', 'No — keep telecommunications public', 15, 148, -0.3, '{public,government,Ogero}', 31),
-- judiciary
('judiciary-independence-parties', 'Yes, more independent now than before', 8, 132, 0.1, '{independent,reform,progress}', 68),
('judiciary-independence-parties', 'Some judges resist pressure, but it is systemic', 27, 447, -1.5, '{systemic,some resistance,mixed}', 42),
('judiciary-independence-parties', 'No — fully controlled by political blocs', 65, 1075, -3.2, '{controlled,political,Bitar,explosion}', 12),
-- land registry
('digital-land-registry', 'Yes — essential for reducing property fraud', 61, 502, 0.5, '{fraud,property,cadastral,reform}', 82),
('digital-land-registry', 'Good idea but implementation will be corrupted', 28, 230, 0.2, '{corruption,implementation,skeptical}', 44),
('digital-land-registry', 'The current system works fine', 11, 91, -0.1, '{status quo,no change}', 29),
-- decentralization
('decentralize-municipal-services', 'Yes — regions deserve autonomy over local services', 44, 508, 0.3, '{autonomy,regions,local}', 72),
('decentralize-municipal-services', 'Only for certain services, not all', 35, 405, 0.1, '{selective,partial,limited}', 55),
('decentralize-municipal-services', 'No — it will deepen sectarian divisions', 21, 243, -0.4, '{sectarian,division,risk}', 28)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- SEED: Poll voices — fixed timestamps, real news URLs, realistic content
-- ============================================================================

INSERT INTO poll_voices (poll_id, platform, author_name, author_handle, content, stance, engagement, external_url, posted_at) VALUES
-- ═══════ Biometric ID ═══════
('biometric-id-system-lebanon', 'Reddit', 'beirut_engineer', 'u/beirut_engineer', 'I work in cybersecurity and I''ve reviewed the draft specs for the biometric ID. The architecture is solid — decentralized model similar to India''s Aadhaar but with better privacy controls. My concern isn''t the tech, it''s operational security. Who''s doing background checks on the people with admin access?', 'Divided', 423, 'https://www.reddit.com/r/lebanon/', '2026-02-21 14:22:00+02'),
('biometric-id-system-lebanon', 'Reddit', 'privacy_first_lb', 'u/privacy_first_lb', 'Yalla here we go again. The government that still uses Windows XP in most ministries wants to collect our fingerprints and iris scans. The Nufous office in Tripoli still loses paper files and we''re giving them biometric data? Ma fi thiqeh.', 'Critical', 891, 'https://www.reddit.com/r/lebanon/', '2026-02-21 11:08:00+02'),
('biometric-id-system-lebanon', 'X', 'Nadia Hassan', '@NadiaHassanLB', 'New: MITAI''s biometric ID pilot in Mount Lebanon processed 12,000 residents in 3 weeks with 97.3% accuracy. But digital rights groups flag the data retention policy hasn''t been published yet.', 'Neutral', 1340, NULL, '2026-02-20 16:45:00+02'),
('biometric-id-system-lebanon', 'X', 'TechLebanon', '@TechLebanon', 'The biometric ID isn''t perfect, but it''s the only way to fix ghost employees in the public sector, eliminate duplicate voter registrations, and modernize social security. Perfect is the enemy of good.', 'Supportive', 2103, NULL, '2026-02-19 09:30:00+02'),
('biometric-id-system-lebanon', 'News', 'L''Orient Today', 'L''Orient Today', 'Lebanon''s proposed biometric ID system draws praise from the World Bank for its technical design, but Amnesty International''s Beirut office raised concerns about the absence of a comprehensive data protection law. The bill has been stuck in parliamentary committee since November 2025.', 'Neutral', 5420, 'https://today.lorientlejour.com/article/1467614/banking-sector-restructure-law-to-be-approved-by-end-of-july-jaber-says.html', '2026-02-18 08:00:00+02'),
('biometric-id-system-lebanon', 'News', 'Executive Magazine', 'Executive Magazine', 'The business case for national digital ID: Lebanon loses an estimated $340M annually to identity fraud in banking, insurance, and government benefits. The question isn''t whether to build it, but whether the political class will allow a system that makes patronage networks transparent.', 'Neutral', 3200, 'https://www.executive-magazine.com/economics-policy/interview-with-ziad-hayek-secretary-general-of-the-high-council-of-privatization-and-ppp', '2026-02-15 10:15:00+02'),
('biometric-id-system-lebanon', 'Forums', 'cybersec_ME', 'cybersec_ME', 'I''ve consulted on digital ID in Jordan and UAE. Lebanon''s draft is technically comparable. The gap is institutional capacity — you need 24/7 SecOps, incident response, regular pen testing. MITAI budgeted for the build but not ongoing security. That''s where projects like this fail.', 'Divided', 289, NULL, '2026-02-14 18:40:00+02'),
('biometric-id-system-lebanon', 'Reddit', 'aub_cs_grad', 'u/aub_cs_grad', 'Applied at MITAI for the ID project. They actually have a real technical interview — coding challenges, system design. First time a government job didn''t start with wasta. My friend works there, they recruited from Google and Amazon''s Beirut offices.', 'Supportive', 567, 'https://www.reddit.com/r/lebanon/', '2026-02-13 22:10:00+02'),

-- ═══════ Institutional Trust ═══════
('trust-institutions-citizen-data', 'Reddit', 'reform_skeptic', 'u/reform_skeptic', 'I''ve lived through every ''new era'' since Taif. Hariri''s Paris III, the Saudi initiative, CEDRE, now MITAI. The playbook never changes: announce, get international funding, hire French consultants, produce a glossy report, nothing changes on the ground. Bas khalas.', 'Critical', 1456, 'https://www.reddit.com/r/lebanon/', '2026-02-22 10:15:00+02'),
('trust-institutions-citizen-data', 'X', 'Lebanese Diaspora Network', '@LebDiaspora', '$7.2B in annual remittances. Zero transparency on how it''s spent. The ''diaspora engagement portal'' is nice PR but until there''s an independent audit of public spending, we''re redirecting support to local NGOs with published financials.', 'Critical', 4200, NULL, '2026-02-21 18:30:00+02'),
('trust-institutions-citizen-data', 'News', 'Economic Research Forum', 'Economic Research Forum', 'Trust in government is unambiguously lower in 2024 compared with 2013 and 2016. Parliament has seen significant decline since 2016. The armed forces remain a resilient and trusted institution, creating an unprecedented divide in institutional trust compared to civil institutions.', 'Neutral', 6100, 'https://theforum.erf.org.eg/2025/01/28/trust-in-lebanons-public-institutions-a-challenge-for-the-new-leadership/', '2026-02-19 07:45:00+02'),
('trust-institutions-citizen-data', 'Reddit', 'expat_dubai_lb', 'u/expat_dubai_lb', 'Left after the explosion in 2020. I watch from Dubai and nothing surprises me. My parents still can''t access their bank deposits. LCPS reports central bank circulars barely restored 3% of frozen deposits in 2025. The system isn''t broken — it''s working exactly as designed for the people at the top.', 'Critical', 923, 'https://www.reddit.com/r/lebanon/', '2026-02-18 21:00:00+02'),
('trust-institutions-citizen-data', 'News', 'Reuters', 'Reuters', 'Lebanon''s new central bank governor Karim Souaid outlined that commercial banks must recapitalize, merge, or close. The restructuring prioritizes small depositors in financial recovery, with the central bank working to reschedule public debt and enable banks to raise capital.', 'Neutral', 8200, 'https://www.reuters.com/world/middle-east/lebanon-central-bank-must-fight-money-laundering-terrorist-financing-new-2025-04-04/', '2026-02-17 12:30:00+02'),
('trust-institutions-citizen-data', 'Reddit', 'achrafieh_local', 'u/achrafieh_local', 'Actually had a positive experience at the Service Lebanon center in Ashrafieh. Got my criminal record certificate in 20 minutes instead of 3 days. It''s not all doom — some services ARE improving. But it''s an island of progress in an ocean of dysfunction.', 'Supportive', 734, 'https://www.reddit.com/r/lebanon/', '2026-02-15 15:20:00+02'),
('trust-institutions-citizen-data', 'News', 'Reuters', 'Reuters', 'Riad Salameh, Lebanon''s former central bank governor who led the institution for three decades, was arrested on fraud, money laundering, and embezzlement charges. The World Bank attributed Lebanon''s 2019 financial collapse to deliberate orchestration involving widespread corruption.', 'Critical', 11400, 'https://www.reuters.com/world/middle-east/who-is-lebanons-riad-salameh-former-cbank-chief-under-arrest-2024-09-03/', '2026-02-12 09:00:00+02'),

-- ═══════ IMF Reform ═══════
('imf-conditions-financial-reform', 'News', 'L''Orient Today', 'L''Orient Today', 'Banking sector restructuring law approved by Cabinet on April 12, referred to Parliament. Finance Minister Jaber says law to be approved by end of July. Progress delayed by disagreement over composition of the Higher Banking Authority. Central bank governor views BCC voting rights dispute as a threat to independence.', 'Neutral', 8400, 'https://today.lorientlejour.com/article/1467614/banking-sector-restructure-law-to-be-approved-by-end-of-july-jaber-says.html', '2026-02-20 08:00:00+02'),
('imf-conditions-financial-reform', 'Reddit', 'econ_aub', 'u/econ_aub', 'The IMF conditions are reasonable if you read the LOI. Banking restructuring would wipe out politically-connected shareholders — that''s why parliament is blocking it. It''s not about sovereignty, it''s about protecting the oligarchy''s deposits.', 'Supportive', 1123, 'https://www.reddit.com/r/lebanon/', '2026-02-19 13:40:00+02'),
('imf-conditions-financial-reform', 'News', 'The National', 'The National', 'Prime Minister Nawaf Salam unveiled a long-awaited banking draft bill that distributes losses from the 2019 economic crisis between banks and the state. Salam described this as a road map to getting out of the crisis. The law requires banks to recapitalize within 12 months or face liquidation.', 'Neutral', 6200, 'https://www.thenationalnews.com/news/mena/2025/12/20/lebanon-drafts-long-awaited-banking-law-to-meet-funding-shortfalls-in-financial-system/', '2026-02-16 10:20:00+02'),
('imf-conditions-financial-reform', 'Reddit', 'lira_tracker', 'u/lira_tracker', 'The lira went from 1,500 to 89,000 since the crisis. My savings are worth 2% of what they were. At this point I''ll accept literally any reform plan that stops the bleeding. IMF, World Bank, aliens — anyone with a plan and a timeline.', 'Supportive', 2340, 'https://www.reddit.com/r/lebanon/', '2026-02-14 20:15:00+02'),
('imf-conditions-financial-reform', 'News', 'LCPS', 'LCPS', 'Central bank circulars in 2025 returned only a fraction of frozen deposits. Banking secrecy was lifted on April 24, 2025, a necessary step for the financial gap resolution. The restructuring requires an estimated $72B gap to be closed between bank liabilities and assets.', 'Neutral', 2900, 'https://www.lcps-lebanon.org/en/articles/details/5004/central-bank-circulars-and-deposit-access-in-2025', '2026-02-11 14:00:00+02'),

-- ═══════ Electricity ═══════
('electricity-reform-progress', 'Reddit', 'generator_victim', 'u/generator_victim', 'Generator subscription: $250/month for 10 amps. EDL gives us 4 hours on a good day. So I''m paying $250/month for the privilege of having electricity like a normal country. In 2026. And they wonder why 40% of the population wants to emigrate.', 'Critical', 3200, 'https://www.reddit.com/r/lebanon/', '2026-02-22 09:45:00+02'),
('electricity-reform-progress', 'X', 'EDL Tracker', '@EDLTracker', 'EDL supply increased to 4 hours in Beirut. Tripoli still at 2. Akkar at 1. Meanwhile the government allocated $400M to power barges instead of investing in permanent generation capacity. Repeating the same mistakes for the 15th consecutive year.', 'Critical', 8900, NULL, '2026-02-21 16:20:00+02'),
('electricity-reform-progress', 'News', 'L''Orient Today', 'L''Orient Today', 'Experts weigh in on why Lebanon''s solar boom is no longer booming. After 340% growth in 2023-2024, installations have slowed. The adoption of Law No. 318/2023 on decentralized renewable energy remains poorly implemented, and grid interconnection rules still haven''t been published.', 'Neutral', 4500, 'https://today.lorientlejour.com/article/1413635/experts-weigh-in-why-is-lebanons-solar-boom-no-longer-booming.html', '2026-02-18 08:30:00+02'),
('electricity-reform-progress', 'Reddit', 'solar_convert', 'u/solar_convert', 'Installed 3kW rooftop solar last year. Cost: $3,800. Generator bill went from $200/mo to $40. ROI in 14 months. The real electricity reform isn''t coming from the government — it''s happening household by household on every rooftop in Lebanon.', 'Supportive', 1890, 'https://www.reddit.com/r/lebanon/', '2026-02-17 11:30:00+02'),
('electricity-reform-progress', 'Reddit', 'tripoli_north', 'u/tripoli_north', 'In the north we get 2 hours of EDL on a good day. Beirut gets 6-8. The regional disparity is criminal. We pay the same (lol) taxes but get half the service. And people in Ashrafieh think the crisis is over because THEY got more hours.', 'Critical', 1560, 'https://www.reddit.com/r/lebanon/', '2026-02-14 19:00:00+02'),
('electricity-reform-progress', 'Reddit', 'bekaa_farmer', 'u/bekaa_farmer', 'Everyone in Beirut talks about digital IDs and AI. I just want running water that doesn''t have to be trucked in. The digital divide is meaningless when there''s a physical services divide. Fix electricity and water first, then talk to me about blockchains.', 'Critical', 2340, 'https://www.reddit.com/r/lebanon/', '2026-02-10 08:00:00+02'),

-- ═══════ Telecom ═══════
('telecom-privatization-ogero', 'Reddit', 'dev_remote_lb', 'u/dev_remote_lb', 'I work remotely for a European company. Internet drops 3-4 times daily. Lost a client during a Zoom presentation because of a disconnection. Fiber is on my street in Hamra but Ogero says ''no capacity.'' Paying first-world prices for dial-up quality.', 'Critical', 2100, 'https://www.reddit.com/r/lebanon/', '2026-02-21 08:45:00+02'),
('telecom-privatization-ogero', 'X', 'Telecom Reform LB', '@TelecomReformLB', 'Lebanon mobile data: $7.4/GB. UAE: $0.88. Jordan: $1.20. We''re paying 6× the regional average for worse service. Privatization isn''t optional — it''s economic survival for every freelancer and remote worker in this country.', 'Supportive', 4100, NULL, '2026-02-19 14:10:00+02'),
('telecom-privatization-ogero', 'News', 'Executive Magazine', 'Executive Magazine', 'Lebanon''s broadband infrastructure remains among the worst in the MENA region. Both mobile operators are profitable but prices remain high due to no competition in fixed-line infrastructure. Ogero''s operational costs exceed revenue by an estimated $180M annually.', 'Neutral', 3600, 'https://www.executive-magazine.com/special-report/the-big-broadband-joke', '2026-02-16 09:30:00+02'),
('telecom-privatization-ogero', 'Reddit', 'gamer_lb', 'u/gamer_lb', '40ms ping to EU servers in 2026. My friends in Amman get 8ms. We literally cannot compete in the digital economy. Every developer I know who hasn''t left is planning to. This isn''t just about gaming — remote work is impossible at these speeds.', 'Critical', 1340, 'https://www.reddit.com/r/lebanon/', '2026-02-15 22:30:00+02'),
('telecom-privatization-ogero', 'Reddit', 'techbro_hamra', 'u/techbro_hamra', 'Applied for a job at MITAI. They have a real technical interview: coding challenges, system design, behavioral. First time I''ve applied for a government role that didn''t start and end with wasta. Whatever you think of MITAI, their hiring process is legit.', 'Supportive', 678, 'https://www.reddit.com/r/lebanon/', '2026-02-13 17:00:00+02'),

-- ═══════ Judiciary ═══════
('judiciary-independence-parties', 'Reddit', 'law_usj', 'u/law_usj', 'Law student at USJ. In constitutional law class the professor openly says the judiciary ''serves political interests.'' This isn''t conspiracy — it''s taught in Lebanese law schools. Article 20 of the constitution guarantees independence. Reality guarantees the opposite.', 'Critical', 892, 'https://www.reddit.com/r/lebanon/', '2026-02-20 13:20:00+02'),
('judiciary-independence-parties', 'News', 'L''Orient Today', 'L''Orient Today', 'Port investigator Judge Tarek Bitar has asked for permission to prosecute top officials implicated in the August 4, 2020 Beirut explosion. MPs Ali Hassan Khalil, Ghazi Zeaiter, and Nouhad Machnouk were summoned during a window when parliamentary immunity was temporarily lifted.', 'Neutral', 12400, 'https://today.lorientlejour.com/article/1267178/port-investigator-tarek-bitar-has-asked-for-permission-to-prosecute-top-officials.html', '2026-02-18 07:30:00+02'),
('judiciary-independence-parties', 'News', 'L''Orient Today', 'L''Orient Today', 'Appeals court throws out claims against Bitar, allowing port investigation to resume. However, tactical legal maneuvers by accused MPs continue — filing lawsuits against judges overseeing dismissal requests against Bitar, preventing those judges from ruling on the case.', 'Neutral', 7200, 'https://today.lorientlejour.com/article/1276813/appeals-court-throws-out-claim-against-bitar-allowing-port-investigation-to-resume.html', '2026-02-15 08:00:00+02'),
('judiciary-independence-parties', 'Reddit', 'aug4_family', 'u/aug4_family', 'My brother was killed at the port. 4 years and $30,000 in legal fees. Investigation blocked 14 times by political immunity claims. When people ask if I trust Lebanese institutions, I don''t have words anymore. Just exhaustion.', 'Critical', 4500, 'https://www.reddit.com/r/lebanon/', '2026-02-13 20:45:00+02'),
('judiciary-independence-parties', 'News', 'L''Orient Today', 'L''Orient Today', 'Port blast investigation postponed indefinitely, again. The investigation remains stalled by systemic judicial paralysis and political resistance from connected officials. Security chief reportedly threatened judge Bitar, stating "We will remove you by force" if legal procedures failed.', 'Critical', 9100, 'https://today.lorientlejour.com/article/1315752/port-blast-investigation-postponed-indefinitely-again.html', '2026-02-10 09:15:00+02'),

-- ═══════ Land Registry ═══════
('digital-land-registry', 'Reddit', 'diaspora_property', 'u/diaspora_property', 'My family owns land in Keserwan. Grandfather''s deed is handwritten in Ottoman Turkish from 1903. Cadastral office ''lost'' the file in 2019. Someone has built on our plot. A digital registry would have prevented this. Every diaspora family I know has a similar story.', 'Supportive', 1890, 'https://www.reddit.com/r/lebanon/', '2026-02-20 19:30:00+02'),
('digital-land-registry', 'News', 'This Is Beirut', 'This Is Beirut', 'Mount Lebanon''s land registry offices, closed since October 2022 following corruption investigations, partially reopened on January 22, 2024, to process over 50,000 pending formalities. Property deed deliveries began through offices in Baabda, Aley, and Chouf.', 'Neutral', 4100, 'https://thisisbeirut.com.lb/articles/1246770/mount-lebanon-land-registry-from-total-closing-to-partial-reopening', '2026-02-17 08:00:00+02'),
('digital-land-registry', 'News', 'Business News', 'Business News', 'Real estate transactions nearly doubled in 2025: 70,981 registered transactions — a 95% increase from 36,382 in 2024. Transaction values surged 113% to $6.16 billion. However, the spike largely reflects clearing of administrative backlogs rather than genuine market recovery.', 'Neutral', 5200, 'https://www.businessnews.com.lb/cms/Story/StoryDetails/12462/Real-estate-transactions-double-in-2025-due-to-backlog.-Numbers-approach-pre-crisis-levels', '2026-02-14 10:00:00+02'),
('digital-land-registry', 'Reddit', 'real_estate_lb', 'u/real_estate_lb', 'The digital land registry is the single most important reform. It would: end property fraud, enable mortgage markets, increase tax revenue, protect diaspora property, reduce court backlogs by 30%. Why hasn''t it happened? The people blocking it profit from the opacity.', 'Supportive', 1230, 'https://www.reddit.com/r/lebanon/', '2026-02-11 15:45:00+02'),

-- ═══════ Decentralization ═══════
('decentralize-municipal-services', 'Reddit', 'saida_south', 'u/saida_south', 'Saida municipality can''t fix a pothole without Interior Ministry approval from Beirut. We collect taxes but 80% goes to the central government. We''re funding Beirut''s recovery with our money while our roads crumble. Decentralize everything.', 'Supportive', 934, 'https://www.reddit.com/r/lebanon/', '2026-02-22 11:30:00+02'),
('decentralize-municipal-services', 'X', 'Municipal Reform LB', '@MuniReformLB', 'Decentralization isn''t about weakening the state — it''s about making it work. Switzerland has 26 cantons and is one of the best-governed on earth. Lebanon already has confessional power distribution; make it geographic and functional instead of sectarian and opaque.', 'Supportive', 1800, NULL, '2026-02-19 10:00:00+02'),
('decentralize-municipal-services', 'Reddit', 'akkar_north', 'u/akkar_north', 'I live in a village in Akkar. Nearest government office: 2 hours away. Roads not maintained since 2017. School has no heating. Someone in Beirut who''s never visited decides our budget. Decentralization isn''t a luxury — it''s basic dignity for everyone outside the capital.', 'Supportive', 1670, 'https://www.reddit.com/r/lebanon/', '2026-02-16 08:20:00+02'),

-- ═══════ Cross-cutting ═══════
('biometric-id-system-lebanon', 'X', 'Dr. Maya Khoury', '@DrMayaKhoury', 'Code for Lebanon graduated 23 engineers. All employed locally. Average salary 3× public sector. Small? Yes. But proof that retention works when programs are designed by engineers who understand the labor market, not bureaucrats.', 'Supportive', 2900, NULL, '2026-02-16 14:30:00+02'),
('trust-institutions-citizen-data', 'X', 'Hassan Chamoun', '@HassanChamoun', 'Spent 4 months getting a building permit through the online portal. 47 visits. 3 offices. 6 stamps. The digital transformation is adding a QR code to the same broken process.', 'Critical', 3800, NULL, '2026-02-13 11:00:00+02')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- SEED: Monitors for MITAI workspace (will be linked after workspace creation)
-- Note: The actual workspace seeding happens via the API/onboarding.
-- These monitor templates use a placeholder workspace_id that should be
-- updated after the MITAI workspace is created.
-- ============================================================================

-- We'll create a function to seed MITAI data for a given workspace
CREATE OR REPLACE FUNCTION seed_mitai_monitors(ws_id UUID) RETURNS void AS $$
DECLARE
  mon1_id UUID;
  mon2_id UUID;
  mon3_id UUID;
BEGIN
  -- Monitor 1: Digital Government
  INSERT INTO monitors (workspace_id, title, description, platforms, regions, keywords, is_active, color, created_at)
  VALUES (ws_id, 'Digital Government & E-Services',
    'Tracks sentiment on biometric ID rollout, digital land registry, and e-government platforms',
    '{reddit,x,news,forums}', '{Lebanon,Diaspora}',
    '{biometric ID,digital ID,land registry,cadastral,e-government,Service Lebanon}',
    true, '#22c55e', now() - interval '40 days')
  RETURNING id INTO mon1_id;

  -- Monitor 2: MITAI & Tech
  INSERT INTO monitors (workspace_id, title, description, platforms, regions, keywords, is_active, color, created_at)
  VALUES (ws_id, 'MITAI Policy & Tech Partnerships',
    'Monitors opinion on MITAI programs, telecom reform, Code for Lebanon, and accelerator results',
    '{x,news,reddit}', '{Lebanon,Middle East}',
    '{MITAI,Sofrecom,Code for Lebanon,accelerator,telecom,Ogero,5G}',
    true, '#8b5cf6', now() - interval '25 days')
  RETURNING id INTO mon2_id;

  -- Monitor 3: Institutional Trust
  INSERT INTO monitors (workspace_id, title, description, platforms, regions, keywords, is_active, color, created_at)
  VALUES (ws_id, 'Institutional Trust & Rule of Law',
    'Broad monitor for trust in public institutions, judiciary independence, anti-corruption, and accountability',
    '{reddit,x,news,forums}', '{Lebanon,Diaspora}',
    '{trust,corruption,judiciary,Bitar,accountability,transparency,parliament}',
    true, '#ef4444', now() - interval '65 days')
  RETURNING id INTO mon3_id;

  -- Link polls to monitors
  INSERT INTO monitor_polls (monitor_id, poll_id, relevance_score) VALUES
    (mon1_id, 'biometric-id-system-lebanon', 1.0),
    (mon1_id, 'digital-land-registry', 0.9),
    (mon2_id, 'telecom-privatization-ogero', 1.0),
    (mon3_id, 'trust-institutions-citizen-data', 1.0),
    (mon3_id, 'judiciary-independence-parties', 0.95)
  ON CONFLICT DO NOTHING;

  -- Create alert rules
  INSERT INTO alerts (workspace_id, monitor_id, type, threshold, channel, is_active) VALUES
    (ws_id, mon3_id, 'velocity_spike', 2.0, 'email', true),
    (ws_id, mon2_id, 'sentiment_flip', NULL, 'both', true),
    (ws_id, mon1_id, 'polarization_shift', 15, 'email', true)
  ON CONFLICT DO NOTHING;

  -- Star important polls
  INSERT INTO enterprise_watchlist (workspace_id, poll_id) VALUES
    (ws_id, 'trust-institutions-citizen-data'),
    (ws_id, 'judiciary-independence-parties'),
    (ws_id, 'biometric-id-system-lebanon')
  ON CONFLICT DO NOTHING;
END;
$$ LANGUAGE plpgsql;
