-- Migration: Drop tables that are no longer used after Authing → Supabase Auth migration
-- Safe to run multiple times (IF EXISTS guards).
--
-- Dropped:
--   public.profiles        — was used by old app-api Edge Function (Authing era); replaced by app_user
--   public.sms_audit_logs  — audit logging was never wired into the live send-sms-hook
--   public.sms_rate_limits — rate limiting was stripped; rateLimit.ts is never imported

drop table if exists public.profiles cascade;
drop table if exists public.sms_audit_logs cascade;
drop table if exists public.sms_rate_limits cascade;
