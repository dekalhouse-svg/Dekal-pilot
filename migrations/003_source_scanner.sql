-- DEKAL PILOT migration 003: discovery source registry and scan history
CREATE TABLE IF NOT EXISTS opportunity_sources (
 id BIGSERIAL PRIMARY KEY,
 name TEXT NOT NULL UNIQUE,
 base_url TEXT NOT NULL,
 source_type TEXT NOT NULL DEFAULT 'official_page',
 country_scope TEXT[] NOT NULL DEFAULT ARRAY['CD']::text[],
 categories TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
 enabled BOOLEAN NOT NULL DEFAULT TRUE,
 trust_level TEXT NOT NULL DEFAULT 'medium',
 last_scanned_at TIMESTAMPTZ,
 last_scan_status TEXT NOT NULL DEFAULT 'never',
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS scan_runs (
 id BIGSERIAL PRIMARY KEY,
 source_id BIGINT REFERENCES opportunity_sources(id) ON DELETE SET NULL,
 started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 finished_at TIMESTAMPTZ,
 status TEXT NOT NULL DEFAULT 'running' CHECK(status IN ('running','success','partial','failed')),
 candidates_found INTEGER NOT NULL DEFAULT 0,
 opportunities_added INTEGER NOT NULL DEFAULT 0,
 notes TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_scan_runs_started ON scan_runs(started_at DESC);
INSERT INTO opportunity_sources(name,base_url,source_type,country_scope,categories,trust_level)
VALUES ('Microtaches — guide RDC','https://app.microtaches.com/fr/blog/travail-en-ligne-rd-congo','official_page',ARRAY['CD'],ARRAY['microtasks'],'medium')
ON CONFLICT(name) DO UPDATE SET base_url=EXCLUDED.base_url,enabled=true,updated_at=now();
UPDATE opportunities SET details = jsonb_build_object(
'payout_methods',jsonb_build_array('Orange Money'),
'payout_threshold','25 000 Ops pour accéder à Orange Money',
'minimum_general_withdrawal','5 000 Ops retirables',
'non_withdrawable_reserve','10 000 Ops',
'kyc_required',true,
'kyc_threshold','À partir de 1 000 Ops; pièce d’identité et justificatif de domicile',
'payout_time','Jusqu’à 3 semaines après validation',
'currency_and_fees','Devise envoyée et frais propres au versement Orange à confirmer dans le compte',
'limitations',jsonb_build_array('Tâches variables selon le pays, le profil et les jours','Aucun revenu horaire garanti','Compte Orange Money au même nom requis'),
'evidence','Guide Microtaches RDC mis à jour le 6 novembre 2026',
'review_required',true
),last_verified_at=now() WHERE source='Microtaches';
