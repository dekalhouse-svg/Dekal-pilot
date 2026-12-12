-- DEKAL PILOT schema migration 001
CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS pilot_settings (key TEXT PRIMARY KEY, value JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS opportunities (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, title TEXT NOT NULL, source TEXT NOT NULL, category TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '', url TEXT, country_code CHAR(2), estimated_gross NUMERIC(14,2), currency CHAR(3),
 estimated_cost NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(estimated_cost>=0), estimated_hours NUMERIC(8,2),
 eligibility_status TEXT NOT NULL DEFAULT 'unverified' CHECK(eligibility_status IN('unverified','eligible','ineligible','needs_review')),
 risk_level TEXT NOT NULL DEFAULT 'medium' CHECK(risk_level IN('low','medium','high','prohibited')),
 status TEXT NOT NULL DEFAULT 'discovered' CHECK(status IN('discovered','evaluating','approved','rejected','in_progress','completed','expired')),
 score NUMERIC(5,2) CHECK(score>=0 AND score<=100), discovered_at TIMESTAMPTZ NOT NULL DEFAULT now(), reviewed_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS tasks (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, opportunity_id BIGINT REFERENCES opportunities(id) ON DELETE SET NULL,
 title TEXT NOT NULL, task_type TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN('queued','running','waiting_approval','succeeded','failed','cancelled')),
 autonomy_level TEXT NOT NULL DEFAULT 'manual' CHECK(autonomy_level IN('automatic','approval_required','manual')),
 idempotency_key TEXT UNIQUE, input JSONB NOT NULL DEFAULT '{}'::jsonb, result JSONB, error TEXT,
 attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts>=0), scheduled_at TIMESTAMPTZ, started_at TIMESTAMPTZ, finished_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS approvals (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, task_id BIGINT REFERENCES tasks(id) ON DELETE CASCADE,
 action_type TEXT NOT NULL, summary TEXT NOT NULL, risk_level TEXT NOT NULL CHECK(risk_level IN('low','medium','high','critical')),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','approved','rejected','expired')),
 requested_at TIMESTAMPTZ NOT NULL DEFAULT now(), decided_at TIMESTAMPTZ, decided_by TEXT, decision_note TEXT
);
CREATE TABLE IF NOT EXISTS financial_transactions (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, opportunity_id BIGINT REFERENCES opportunities(id) ON DELETE SET NULL,
 task_id BIGINT REFERENCES tasks(id) ON DELETE SET NULL, platform TEXT NOT NULL,
 transaction_type TEXT NOT NULL CHECK(transaction_type IN('earning','fee','expense','withdrawal','reinvestment')),
 status TEXT NOT NULL DEFAULT 'estimated' CHECK(status IN('estimated','submitted','pending','approved','available','withdrawal_requested','received_verified','rejected','cancelled')),
 amount NUMERIC(14,2) NOT NULL CHECK(amount>=0), currency CHAR(3) NOT NULL, external_reference TEXT, evidence_url TEXT,
 occurred_at TIMESTAMPTZ, verified_at TIMESTAMPTZ, notes TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS connected_accounts (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, provider TEXT NOT NULL, account_label TEXT NOT NULL,
 permission_scope JSONB NOT NULL DEFAULT '[]'::jsonb, secret_reference TEXT,
 status TEXT NOT NULL DEFAULT 'unconfigured' CHECK(status IN('unconfigured','pending_authorization','authorized','paused','revoked')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE(provider,account_label)
);
CREATE TABLE IF NOT EXISTS audit_logs (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor TEXT NOT NULL DEFAULT 'system', event_type TEXT NOT NULL,
 resource_type TEXT, resource_id TEXT, outcome TEXT NOT NULL CHECK(outcome IN('success','blocked','failure','info')),
 details JSONB NOT NULL DEFAULT '{}'::jsonb, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_opportunities_status_score ON opportunities(status,score DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_status_schedule ON tasks(status,scheduled_at);
CREATE INDEX IF NOT EXISTS idx_approvals_status_requested ON approvals(status,requested_at);
CREATE INDEX IF NOT EXISTS idx_financial_status_type ON financial_transactions(status,transaction_type);
INSERT INTO schema_migrations(version) VALUES('001_initial_pilot_schema') ON CONFLICT(version) DO NOTHING;
INSERT INTO pilot_settings(key,value) VALUES('autonomy_enabled','false'::jsonb),('starting_capital_usd','0'::jsonb),('reinvestment_percent','0'::jsonb),('daily_spend_limit','0'::jsonb),('monthly_spend_limit','0'::jsonb),('emergency_stop','true'::jsonb) ON CONFLICT(key) DO NOTHING;
