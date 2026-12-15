-- Mais eventos para medir onde as pessoas desistem (sem cookies nem dados pessoais).
alter table public.events drop constraint if exists events_name_check;
alter table public.events add constraint events_name_check check (name in ('pageview','quote_submitted','wa_click','track_used','product_view','form_start','help_used','category_click','copy_code'));
