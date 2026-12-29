-- Migration: the site a user's Telegram alert links open (Dexscreener, FOMO, Axiom, Jupiter, Pump.fun).
-- Run this in the Supabase SQL editor for existing projects (after 006-telegram-alerts.sql).
-- Fresh installs get it from ../schema.sql. The backend checks the value (lib/link-platforms.ts).
alter table public.telegram_links add column if not exists link_platform text not null default 'dexscreener';
