-- ============================================================================
-- SAUT — Hide Lebanese seed polls from public view
-- They were test data; the platform targets an international audience.
-- Setting is_live=false keeps the data but removes them from the homepage.
-- ============================================================================

update polls set is_live = false where id in (
  'biometric-id-system-lebanon',
  'trust-institutions-citizen-data',
  'imf-conditions-financial-reform',
  'electricity-reform-progress',
  'telecom-privatization-ogero',
  'judiciary-independence-parties',
  'digital-land-registry',
  'decentralize-municipal-services'
);
