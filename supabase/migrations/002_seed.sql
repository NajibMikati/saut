-- ============================================================================
-- SAUT — Seed data (8 opinion polls)
-- Run AFTER 001_polls.sql
-- ============================================================================

insert into polls (id, topic, status, is_live, created_by, tier_required, sources, languages, category, community_summary, created_at, updated_at) values
('poll-001', 'Is Trump''s border crackdown going too far?', 'active', true, 'system', 'free', '{reddit,x,youtube}', '{en}', 'Politics', 'Public opinion is sharply divided, with strong voices on both sides dominating social media. Critics argue current enforcement measures violate civil liberties and target vulnerable communities, while supporters point to border security data showing reduced crossings. A significant faction pushes for even stricter measures, making this one of the most contentious domestic policy debates online.', now() - interval '14 hours', now() - interval '1 hour'),
('poll-002', 'Should the US send more military aid to Ukraine?', 'active', true, 'system', 'free', '{reddit,x}', '{en}', 'Politics', 'The debate has intensified as the conflict enters its fourth year. Pro-aid voices cite geopolitical stability and alliance obligations, while opponents across the political spectrum argue for redirecting funds to domestic priorities. Isolationist sentiment has grown notably on Reddit and X, particularly among younger demographics.', now() - interval '32 hours', now() - interval '2 hours'),
('poll-003', 'Is the US heading into a recession in 2026?', 'active', true, 'system', 'free', '{reddit,x,youtube}', '{en}', 'Economics', 'Economic anxiety is running high across social media despite mixed signals from traditional indicators. Job market fears and housing affordability dominate the conversation, with personal anecdotes of financial strain fueling pessimism. Optimists point to strong corporate earnings and low unemployment, but they are increasingly outnumbered in online discourse.', now() - interval '20 hours', now() - interval '1 hour'),
('poll-004', 'Is AI already replacing too many jobs?', 'active', true, 'system', 'free', '{reddit,x,youtube}', '{en}', 'Tech', 'This has become one of the most emotionally charged tech debates online. Workers in creative, customer service, and entry-level roles are sharing stories of displacement, while tech industry voices argue AI is creating entirely new categories of work. The nuance is getting lost in polarized takes, but the concern is real and widespread.', now() - interval '16 hours', now() - interval '1 hour'),
('poll-005', 'Should social media platforms be regulated like utilities?', 'active', true, 'system', 'free', '{reddit,x}', '{en}', 'Tech', 'A rare area of partial bipartisan agreement online. Both progressive and conservative voices express frustration with platform power, though they disagree sharply on what regulation should look like. The only partially camp is growing as people seek a middle ground between free speech concerns and content moderation demands.', now() - interval '26 hours', now() - interval '2 hours'),
('poll-006', 'Is LeBron James the GOAT?', 'active', true, 'system', 'free', '{reddit,x,youtube}', '{en}', 'Sports', 'The eternal basketball debate continues to generate massive engagement. LeBron''s longevity and all-around stats fuel his supporters, while Jordan purists point to the perfect Finals record and cultural impact. The conversation resurfaces with every major LeBron milestone, keeping it perpetually trending in sports communities.', now() - interval '10 hours', now() - interval '1 hour'),
('poll-007', 'Has cancel culture gone too far?', 'active', false, 'system', 'free', '{reddit,x,youtube}', '{en}', 'Culture', 'One of the most polarizing cultural debates online. Those who say it has gone too far cite examples of disproportionate consequences for minor offenses, while defenders argue it is simply accountability long overdue. A growing contingent dismisses the entire concept as a media fabrication, adding a third dimension to an already heated discourse.', now() - interval '38 hours', now() - interval '3 hours'),
('poll-008', 'Should the US rejoin the Paris Climate Agreement?', 'active', true, 'system', 'free', '{reddit,x}', '{en}', 'Climate', 'Environmental policy discourse has shifted since the US withdrawal. Climate advocates push for immediate reentry, arguing every year of delay has compounding consequences. Skeptics question the agreement enforcement mechanisms and economic impact. The new terms position has gained traction among moderates who want climate action but on more favorable terms for American industry.', now() - interval '22 hours', now() - interval '2 hours');

-- Poll options
insert into poll_options (poll_id, name, percentage, post_count, delta_24h, keywords, sentiment_score) values
-- poll-001
('poll-001', 'Yes', 38, 12996, 2.4, '{civil liberties,immigration,enforcement}', 68),
('poll-001', 'No', 35, 11970, -1.8, '{border security,law and order,sovereignty}', 72),
('poll-001', 'It''s not far enough', 27, 9234, -0.6, '{stricter,deportation,national security}', 65),
-- poll-002
('poll-002', 'Yes', 44, 12540, -1.3, '{NATO,alliance,democracy}', 61),
('poll-002', 'No', 31, 8835, 2.1, '{spending,domestic priorities,deficit}', 58),
('poll-002', 'We should stay out entirely', 25, 7125, -0.8, '{isolationism,no war,peace}', 54),
-- poll-003
('poll-003', 'Yes, definitely', 33, 7524, 3.1, '{layoffs,housing,inflation}', 72),
('poll-003', 'Probably', 42, 9576, 1.2, '{slowdown,indicators,cautious}', 65),
('poll-003', 'No chance', 25, 5700, -4.3, '{employment,earnings,growth}', 48),
-- poll-004
('poll-004', 'Yes', 41, 15826, 3.8, '{automation,displacement,layoffs}', 78),
('poll-004', 'Not yet', 34, 13124, -1.6, '{augmentation,early days,transition}', 62),
('poll-004', 'It''s creating more than it''s taking', 25, 9650, -2.2, '{new roles,productivity,opportunity}', 55),
-- poll-005
('poll-005', 'Yes', 47, 8883, 1.5, '{monopoly,public interest,accountability}', 70),
('poll-005', 'No', 21, 3969, -2.3, '{free market,innovation,overreach}', 52),
('poll-005', 'Only partially', 32, 6048, 0.8, '{middle ground,targeted,compromise}', 60),
-- poll-006
('poll-006', 'Yes', 39, 16107, 2.9, '{longevity,all-around,stats}', 85),
('poll-006', 'No', 23, 9499, -1.4, '{overrated,rings,competition}', 60),
('poll-006', 'It''s Michael Jordan', 38, 15694, -1.5, '{6-0,clutch,cultural impact}', 82),
-- poll-007
('poll-007', 'Yes', 52, 16380, 1.7, '{overcorrection,mob mentality,free speech}', 74),
('poll-007', 'No', 28, 8820, -0.9, '{accountability,consequences,justice}', 62),
('poll-007', 'It''s not real', 20, 6300, -0.8, '{fabricated,media narrative,distraction}', 50),
-- poll-008
('poll-008', 'Yes', 44, 6908, 1.9, '{climate crisis,cooperation,urgency}', 68),
('poll-008', 'No', 23, 3611, -1.1, '{sovereignty,economic cost,ineffective}', 55),
('poll-008', 'Only with new terms', 33, 5181, -0.8, '{renegotiate,fairness,industry}', 60);
