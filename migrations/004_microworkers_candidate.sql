-- DEKAL PILOT migration 004: add Microworkers as a payout-review candidate
INSERT INTO opportunity_sources(name,base_url,source_type,country_scope,categories,trust_level)
VALUES ('Microworkers — FAQ officielle','https://www.microworkers.com/faq.php','official_page',ARRAY['CD'],ARRAY['microtasks'],'high')
ON CONFLICT(name) DO UPDATE SET base_url=EXCLUDED.base_url,enabled=true,updated_at=now();

INSERT INTO opportunities(title,source,category,description,url,country_code,eligibility_status,risk_level,status,score,details,last_verified_at)
SELECT
 'Microworkers — micro-tâches internationales',
 'Microworkers',
 'microtasks',
 'Plateforme de micro-tâches. La FAQ officielle décrit les modes de paiement et le KYC, mais précise que les options de retrait varient selon le pays. La disponibilité effective en RDC doit être vérifiée dans le compte Worker avant toute candidature.',
 'https://www.microworkers.com/faq.php',
 'CD',
 'needs_review',
 'medium',
 'discovered',
 28,
 jsonb_build_object(
  'evidence','FAQ officielle Microworkers consultée le 12 décembre 2026',
  'payout_methods_listed',jsonb_build_array('Airtm','PayPal','Skrill','Payoneer','Transpay','Onto'),
  'payout_availability','Varie selon le pays; la FAQ demande de vérifier la page Withdrawal du compte Worker',
  'minimums_usd',jsonb_build_object('Airtm',9,'PayPal',9,'Skrill',9,'Onto',9,'Transpay',10,'Payoneer',20),
  'payment_schedule','Paiements annoncés du lundi au vendredi; FAQ guidelines mentionne les traitements mercredi et dimanche — à confirmer dans le compte',
  'kyc_required',true,
  'kyc_trigger','À partir de 1 USD gagné; pièce d’identité et selfies demandés',
  'dr_congo_payout_confirmed',false,
  'limitations',jsonb_build_array('Aucune preuve officielle trouvée que ces options sont disponibles pour un compte résident en RDC','Aucun revenu garanti','Ne pas créer de compte ni fournir de KYC avant validation des moyens de retrait'),
  'review_required',true
 ),
 now()
WHERE NOT EXISTS (SELECT 1 FROM opportunities WHERE source='Microworkers');
