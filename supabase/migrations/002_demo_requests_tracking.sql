-- Funil unificado: atribuição (UTMs, Meta) e consentimento LGPD em demo_requests
-- NÃO aplicado automaticamente. Rodar no SQL Editor do Supabase ANTES de publicar
-- a nova versão da Edge Function submit-lead (a função tem fallback se as colunas não existirem).

alter table demo_requests
  add column if not exists utm_source          text,
  add column if not exists utm_medium          text,
  add column if not exists utm_campaign        text,
  add column if not exists utm_content         text,
  add column if not exists utm_term            text,
  add column if not exists fbclid              text,
  add column if not exists fbp                 text,
  add column if not exists fbc                 text,
  add column if not exists pagina              text,
  add column if not exists event_id            text,
  add column if not exists consentimento_lgpd  boolean,
  add column if not exists consentimento_em    timestamptz,
  -- first touch / last touch, referrer, user agent
  add column if not exists tracking            jsonb not null default '{}'::jsonb;

create index if not exists demo_requests_utm_campaign_idx on demo_requests (utm_campaign);
create index if not exists demo_requests_created_at_idx  on demo_requests (created_at desc);
