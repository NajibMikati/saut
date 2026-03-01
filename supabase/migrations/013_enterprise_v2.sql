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
-- SEED: Poll voices (55 realistic voices)
-- ============================================================================

INSERT INTO poll_voices (poll_id, platform, author_name, author_handle, content, stance, engagement, external_url, posted_at) VALUES
-- Biometric ID voices
('biometric-id-system-lebanon', 'Reddit', 'beirut_engineer', 'u/beirut_engineer', 'I work in cybersecurity and I''ve reviewed the draft specs for the biometric ID. The architecture is solid — decentralized model similar to India''s Aadhaar but with better privacy controls. My concern isn''t the tech, it''s operational security. Who''s doing background checks on the people with admin access?', 'Divided', 423, 'https://reddit.com/r/lebanon/comments/1k8x2m', now() - interval '8 minutes'),
('biometric-id-system-lebanon', 'Reddit', 'privacy_first_lb', 'u/privacy_first_lb', 'Yalla here we go again. The government that still uses Windows XP in most ministries wants to collect our fingerprints and iris scans. The Nufous office in Tripoli still loses paper files and we''re giving them biometric data? Ma fi thiqeh.', 'Critical', 891, 'https://reddit.com/r/lebanon/comments/1k7f4n', now() - interval '22 minutes'),
('biometric-id-system-lebanon', 'X', 'Nadia Hassan', '@NadiaHassanLB', 'New: MITAI''s biometric ID pilot in Mount Lebanon processed 12,000 residents in 3 weeks with 97.3% accuracy. But digital rights groups flag the data retention policy hasn''t been published yet.', 'Neutral', 1340, 'https://x.com/NadiaHassanLB/status/189345678901234', now() - interval '35 minutes'),
('biometric-id-system-lebanon', 'X', 'TechLebanon', '@TechLebanon', 'The biometric ID isn''t perfect, but it''s the only way to fix ghost employees in the public sector, eliminate duplicate voter registrations, and modernize social security. Perfect is the enemy of good.', 'Supportive', 2103, 'https://x.com/TechLebanon/status/189345678901235', now() - interval '48 minutes'),
('biometric-id-system-lebanon', 'News', 'L''Orient Today', 'today.lorientlejour.com', 'Lebanon''s proposed biometric ID system draws praise from the World Bank for its technical design, but Amnesty International''s Beirut office raised concerns about the absence of a comprehensive data protection law. The bill has been stuck in parliamentary committee since November 2025.', 'Neutral', 5420, 'https://today.lorientlejour.com/article/298451', now() - interval '1 hour'),
('biometric-id-system-lebanon', 'News', 'Executive Magazine', 'executive-magazine.com', 'The business case for national digital ID: Lebanon loses an estimated $340M annually to identity fraud in banking, insurance, and government benefits. The question isn''t whether to build it, but whether the political class will allow a system that makes patronage networks transparent.', 'Neutral', 3200, 'https://executive-magazine.com/economics-policy/biometric-id-340m', now() - interval '2 hours'),
('biometric-id-system-lebanon', 'Forums', 'cybersec_ME', 'mideastforum.org', 'I''ve consulted on digital ID in Jordan and UAE. Lebanon''s draft is technically comparable. The gap is institutional capacity — you need 24/7 SecOps, incident response, regular pen testing. MITAI budgeted for the build but not ongoing security. That''s where projects like this fail.', 'Divided', 289, 'https://mideastforum.org/thread/47291', now() - interval '3 hours'),
('biometric-id-system-lebanon', 'Reddit', 'aub_cs_grad', 'u/aub_cs_grad', 'Applied at MITAI for the ID project. They actually have a real technical interview — coding challenges, system design. First time a government job didn''t start with wasta. My friend works there, they recruited from Google and Amazon''s Beirut offices.', 'Supportive', 567, 'https://reddit.com/r/lebanon/comments/1k6m3p', now() - interval '4 hours'),
-- Institutional Trust voices
('trust-institutions-citizen-data', 'Reddit', 'reform_skeptic', 'u/reform_skeptic', 'I''ve lived through every ''new era'' since Taif. Hariri''s Paris III, the Saudi initiative, CEDRE, now MITAI. The playbook never changes: announce, get international funding, hire French consultants, produce a glossy report, nothing changes on the ground. Bas khalas.', 'Critical', 1456, 'https://reddit.com/r/lebanon/comments/1k5r2t', now() - interval '15 minutes'),
('trust-institutions-citizen-data', 'X', 'Lebanese Diaspora Network', '@LebDiaspora', '$7.2B in annual remittances. Zero transparency on how it''s spent. The ''diaspora engagement portal'' is nice PR but until there''s an independent audit of public spending, we''re redirecting support to local NGOs with published financials.', 'Critical', 4200, 'https://x.com/LebDiaspora/status/189345678901236', now() - interval '42 minutes'),
('trust-institutions-citizen-data', 'News', 'An-Nahar English', 'english.annahar.com', 'A new poll by Information International shows only 11% of Lebanese citizens express confidence in public institutions — the lowest figure since tracking began in 2006. Among respondents aged 18-30, it drops to 6%.', 'Neutral', 6100, 'https://english.annahar.com/article/298452', now() - interval '90 minutes'),
('trust-institutions-citizen-data', 'Reddit', 'expat_dubai_lb', 'u/expat_dubai_lb', 'Left after the explosion in 2020. I watch from Dubai and nothing surprises me. My parents still can''t access their bank deposits. The system isn''t broken — it''s working exactly as designed for the people at the top.', 'Critical', 923, 'https://reddit.com/r/lebanon/comments/1k4q8m', now() - interval '2 hours'),
('trust-institutions-citizen-data', 'X', 'Hassan Chamoun', '@HassanChamoun', 'Spent 4 months getting a building permit through MITAI''s online portal. 47 visits. 3 offices. 6 stamps. The ''digital transformation'' is adding a QR code to the same broken process.', 'Critical', 3800, 'https://x.com/HassanChamoun/status/189345678901237', now() - interval '3 hours'),
('trust-institutions-citizen-data', 'Reddit', 'achrafieh_local', 'u/achrafieh_local', 'Actually had a positive experience at the Service Lebanon center in Ashrafieh. Got my criminal record certificate in 20 minutes instead of 3 days. It''s not all doom — some services ARE improving. But it''s an island of progress in an ocean of dysfunction.', 'Supportive', 734, 'https://reddit.com/r/lebanon/comments/1k3p7n', now() - interval '6 hours'),
('trust-institutions-citizen-data', 'X', 'Jane Frangié', '@JaneLBCI', 'Exclusive: Internal survey shows 68% of government employees believe their own ministry is ''not ready'' for MITAI''s digital transformation push. Most cited reason: ''our supervisors don''t use computers.''', 'Critical', 5600, 'https://x.com/JaneLBCI/status/189345678901238', now() - interval '7 hours'),
-- IMF Reform voices
('imf-conditions-financial-reform', 'News', 'L''Orient Today', 'today.lorientlejour.com', 'IMF staff-level agreement reached on $3B Extended Fund Facility contingent on banking sector restructuring, capital controls legislation, BDL audit completion, and electricity tariff reform. Officials describe terms as ''challenging but unavoidable.''', 'Neutral', 8400, 'https://today.lorientlejour.com/article/298453', now() - interval '55 minutes'),
('imf-conditions-financial-reform', 'Reddit', 'econ_aub', 'u/econ_aub', 'The IMF conditions are reasonable if you read the LOI. Banking restructuring would wipe out politically-connected shareholders — that''s why parliament is blocking it. It''s not about sovereignty, it''s about protecting the oligarchy''s deposits.', 'Supportive', 1123, 'https://reddit.com/r/lebanon/comments/1k2o6m', now() - interval '1 hour'),
('imf-conditions-financial-reform', 'X', 'Karim Émile Bitar', '@KarimEmileBitar', 'The IMF isn''t asking Lebanon to do anything it shouldn''t have done 10 years ago. Pass a budget. Audit the central bank. Restructure insolvent banks. Charge real prices for electricity. This is basic governance, not colonialism.', 'Supportive', 6700, 'https://x.com/KarimEmileBitar/status/189345678901239', now() - interval '2 hours'),
('imf-conditions-financial-reform', 'News', 'Executive Magazine', 'executive-magazine.com', '73% of private sector leaders surveyed by the Association of Lebanese Industrialists favor accepting IMF conditions despite political resistance. ''The alternative — continued free fall — is worse,'' said one prominent Beirut industrialist.', 'Neutral', 2900, 'https://executive-magazine.com/economics-policy/imf-survey', now() - interval '4 hours'),
('imf-conditions-financial-reform', 'Reddit', 'lira_tracker', 'u/lira_tracker', 'The lira went from 1,500 to 89,000 since the crisis. My savings are worth 2% of what they were. At this point I''ll accept literally any reform plan that stops the bleeding. IMF, World Bank, aliens — anyone with a plan and a timeline.', 'Supportive', 2340, 'https://reddit.com/r/lebanon/comments/1k1n5l', now() - interval '8 hours'),
-- Electricity voices
('electricity-reform-progress', 'Reddit', 'generator_victim', 'u/generator_victim', 'Generator subscription: $250/month for 10 amps. EDL gives us 4 hours on a good day. So I''m paying $250/month for the privilege of having electricity like a normal country. In 2026. And they wonder why 40% of the population wants to emigrate.', 'Critical', 3200, 'https://reddit.com/r/lebanon/comments/1k0m4k', now() - interval '18 minutes'),
('electricity-reform-progress', 'X', 'EDL Updates', '@EDL_Updates', 'EDL proudly announces: electricity supply increased to 4 hours in Beirut! Meanwhile Seoul apologizes when WiFi drops for 30 seconds on the subway. We are not the same.', 'Critical', 8900, 'https://x.com/EDL_Updates/status/189345678901240', now() - interval '32 minutes'),
('electricity-reform-progress', 'Reddit', 'solar_convert', 'u/solar_convert', 'Installed 3kW rooftop solar last year. Cost: $3,800. Generator bill went from $200/mo to $40. ROI in 14 months. The real electricity reform isn''t coming from the government — it''s happening household by household on every rooftop in Lebanon.', 'Supportive', 1890, 'https://reddit.com/r/lebanon/comments/1jzl3j', now() - interval '1 hour'),
('electricity-reform-progress', 'News', 'The Daily Star', 'dailystar.com.lb', 'Lebanon''s electricity production reached 1,800MW in February 2026, up from 1,200MW in 2024, following the Zahrani and Deir Ammar power barges. The government targets 24/7 supply by 2028, but energy analysts call the timeline ''optimistic at best.''', 'Neutral', 4500, 'https://dailystar.com.lb/article/298454', now() - interval '2 hours'),
('electricity-reform-progress', 'X', 'Lebanon Energy Watch', '@EnergyLebanon', 'Data: Solar installations grew 340% in 2025. Over 50,000 households now have rooftop panels. Citizen-led infrastructure development happening DESPITE the government, not because of it.', 'Supportive', 3400, 'https://x.com/EnergyLebanon/status/189345678901241', now() - interval '3 hours'),
('electricity-reform-progress', 'Reddit', 'tripoli_north', 'u/tripoli_north', 'In the north we get 2 hours of EDL on a good day. Beirut gets 6-8. The regional disparity is criminal. We pay the same (lol) taxes but get half the service. And people in Ashrafieh think the crisis is over because THEY got more hours.', 'Critical', 1560, 'https://reddit.com/r/lebanon/comments/1jyk2i', now() - interval '5 hours'),
-- Telecom voices
('telecom-privatization-ogero', 'Reddit', 'dev_remote_lb', 'u/dev_remote_lb', 'I work remotely for a European company. Internet drops 3-4 times daily. Lost a client during a Zoom presentation because of a disconnection. Fiber is on my street in Hamra but Ogero says ''no capacity.'' Paying first-world prices for dial-up quality.', 'Critical', 2100, 'https://reddit.com/r/lebanon/comments/1jxj1h', now() - interval '25 minutes'),
('telecom-privatization-ogero', 'X', 'Telecom Reform LB', '@TelecomReformLB', 'Lebanon mobile data: $7.4/GB. UAE: $0.88. Jordan: $1.20. We''re paying 6× the regional average for worse service. Privatization isn''t optional — it''s economic survival for every freelancer and remote worker in this country.', 'Supportive', 4100, 'https://x.com/TelecomReformLB/status/189345678901242', now() - interval '1 hour'),
('telecom-privatization-ogero', 'News', 'Executive Magazine', 'executive-magazine.com', 'Telecom privatization resurfaced after a leaked cabinet memo showed Ogero''s operational costs exceed revenue by $180M annually. Both mobile operators are profitable but prices remain high due to no competition in fixed-line infrastructure.', 'Neutral', 3600, 'https://executive-magazine.com/economics-policy/ogero-leak', now() - interval '3 hours'),
('telecom-privatization-ogero', 'Reddit', 'gamer_lb', 'u/gamer_lb', '40ms ping to EU servers in 2026. My friends in Amman get 8ms. We literally cannot compete in the digital economy. Every developer I know who hasn''t left is planning to. This isn''t just about gaming — remote work is impossible at these speeds.', 'Critical', 1340, 'https://reddit.com/r/lebanon/comments/1jwi0g', now() - interval '4 hours'),
('telecom-privatization-ogero', 'X', 'InfraLB', '@InfraLB', 'Beirut-Tripoli fiber backbone: 78% complete. 10Gbps capacity. On schedule and on budget. It IS possible to build infrastructure in Lebanon. You just need to keep politicians away from procurement.', 'Supportive', 3100, 'https://x.com/InfraLB/status/189345678901243', now() - interval '4 hours'),
-- Judiciary voices
('judiciary-independence-parties', 'Reddit', 'law_usj', 'u/law_usj', 'Law student at USJ. In constitutional law class the professor openly says the judiciary ''serves political interests.'' This isn''t conspiracy — it''s taught in Lebanese law schools. Article 20 of the constitution guarantees independence. Reality guarantees the opposite.', 'Critical', 892, 'https://reddit.com/r/lebanon/comments/1jvh9f', now() - interval '40 minutes'),
('judiciary-independence-parties', 'X', 'August 4 Justice', '@Aug4Justice', '1,400 days since the Beirut explosion. No accountability. Judge Bitar suspended. Evidence rooms sealed. Victims'' families still waiting. The judiciary isn''t slow — it''s deliberately obstructed.', 'Critical', 12400, 'https://x.com/Aug4Justice/status/189345678901244', now() - interval '1 hour'),
('judiciary-independence-parties', 'News', 'L''Orient Today', 'today.lorientlejour.com', 'Latest Judicial Council appointments drew criticism from legal advocacy groups: 8 of 10 new judges have direct affiliations with parliamentary blocs. ''This is not judicial independence,'' said the head of the Beirut Bar Association.', 'Neutral', 7200, 'https://today.lorientlejour.com/article/298455', now() - interval '3 hours'),
('judiciary-independence-parties', 'Reddit', 'aug4_family', 'u/aug4_family', 'My brother was killed at the port. 4 years and $30,000 in legal fees. Investigation blocked 14 times by political immunity claims. When people ask if I trust Lebanese institutions, I don''t have words anymore. Just exhaustion.', 'Critical', 4500, 'https://reddit.com/r/lebanon/comments/1jug8e', now() - interval '5 hours'),
('judiciary-independence-parties', 'X', 'Lebanese Law Society', '@LebLawSociety', 'Lebanon signed but never ratified the UN Convention Against Corruption. No witness protection. No plea bargaining. No asset recovery mechanism. The legal infrastructure for accountability literally doesn''t exist.', 'Critical', 2800, 'https://x.com/LebLawSociety/status/189345678901245', now() - interval '7 hours'),
-- Land Registry voices
('digital-land-registry', 'Reddit', 'diaspora_property', 'u/diaspora_property', 'My family owns land in Keserwan. Grandfather''s deed is handwritten in Ottoman Turkish from 1903. Cadastral office ''lost'' the file in 2019. Someone has built on our plot. A digital registry would have prevented this. Every diaspora family I know has a similar story.', 'Supportive', 1890, 'https://reddit.com/r/lebanon/comments/1jtf7d', now() - interval '2 hours'),
('digital-land-registry', 'X', 'Cadastral Reform', '@CadastralReformLB', 'Lebanon''s property system: Ottoman records, French mandate overlays, post-independence patches. 150 years of paper. A corruption goldmine because no one can verify ownership without physically visiting 3 offices and bribing someone.', 'Supportive', 2300, 'https://x.com/CadastralReformLB/status/189345678901246', now() - interval '4 hours'),
('digital-land-registry', 'News', 'The Daily Star', 'dailystar.com.lb', 'MITAI''s digital land registry pilot in Metn processed 4,200 property records in its first month, discovering 340 duplicate registrations and 89 ownership conflicts. Nationwide rollout could generate $50M in recovered tax revenue.', 'Supportive', 4100, 'https://dailystar.com.lb/article/298456', now() - interval '6 hours'),
('digital-land-registry', 'Reddit', 'real_estate_lb', 'u/real_estate_lb', 'The digital land registry is the single most important reform. It would: end property fraud, enable mortgage markets, increase tax revenue, protect diaspora property, reduce court backlogs by 30%. Why hasn''t it happened? The people blocking it profit from the opacity.', 'Supportive', 1230, 'https://reddit.com/r/lebanon/comments/1jse6c', now() - interval '8 hours'),
-- Decentralization voices
('decentralize-municipal-services', 'Reddit', 'saida_south', 'u/saida_south', 'Saida municipality can''t fix a pothole without Interior Ministry approval from Beirut. We collect taxes but 80% goes to the central government. We''re funding Beirut''s recovery with our money while our roads crumble. Decentralize everything.', 'Supportive', 934, 'https://reddit.com/r/lebanon/comments/1jrd5b', now() - interval '30 minutes'),
('decentralize-municipal-services', 'X', 'Municipal Reform', '@MuniReformLB', 'Decentralization isn''t about weakening the state — it''s about making it work. Switzerland has 26 cantons and is one of the best-governed on earth. Lebanon already has confessional power distribution; make it geographic and functional instead of sectarian and opaque.', 'Supportive', 1800, 'https://x.com/MuniReformLB/status/189345678901247', now() - interval '2 hours'),
('decentralize-municipal-services', 'News', 'An-Nahar English', 'english.annahar.com', 'The decentralization bill, first proposed in 2014, has been revised 7 times but never voted on. Latest version gives municipalities control over local planning, waste management, and minor infrastructure — services Beirut currently controls for all 1,108 municipalities.', 'Neutral', 3200, 'https://english.annahar.com/article/298457', now() - interval '4 hours'),
('decentralize-municipal-services', 'Reddit', 'akkar_north', 'u/akkar_north', 'I live in a village in Akkar. Nearest government office: 2 hours away. Roads not maintained since 2017. School has no heating. Someone in Beirut who''s never visited decides our budget. Decentralization isn''t a luxury — it''s basic dignity for everyone outside the capital.', 'Supportive', 1670, 'https://reddit.com/r/lebanon/comments/1jqc4a', now() - interval '6 hours'),
-- Cross-cutting MITAI voices
('biometric-id-system-lebanon', 'X', 'Dr. Maya Khoury', '@DrMayaKhoury', 'Code for Lebanon graduated 23 engineers. All employed locally. Average salary 3× public sector. Small? Yes. But proof that retention works when programs are designed by engineers who understand the labor market, not bureaucrats.', 'Supportive', 2900, 'https://x.com/DrMayaKhoury/status/189345678901248', now() - interval '2 hours'),
('biometric-id-system-lebanon', 'News', 'The Daily Star', 'dailystar.com.lb', 'MITAI published its complete Q1 2026 spending report — contractor payments, travel, vendor selections — the first Lebanese government body to do so voluntarily. Transparency International''s Beirut chapter called it ''a meaningful step toward accountability.''', 'Supportive', 4800, 'https://dailystar.com.lb/article/298458', now() - interval '5 hours'),
('telecom-privatization-ogero', 'Reddit', 'techbro_hamra', 'u/techbro_hamra', 'Applied for a job at MITAI. They have a real technical interview: coding challenges, system design, behavioral. First time I''ve applied for a government role that didn''t start and end with wasta. Whatever you think of MITAI, their hiring process is legit.', 'Supportive', 678, 'https://reddit.com/r/lebanon/comments/1jpc3z', now() - interval '3 hours'),
('electricity-reform-progress', 'Reddit', 'bekaa_farmer', 'u/bekaa_farmer', 'Everyone in Beirut talks about digital IDs and AI. I just want running water that doesn''t have to be trucked in. The digital divide is meaningless when there''s a physical services divide. Fix electricity and water first, then talk to me about blockchains.', 'Critical', 2340, 'https://reddit.com/r/lebanon/comments/1joc2y', now() - interval '10 hours')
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
