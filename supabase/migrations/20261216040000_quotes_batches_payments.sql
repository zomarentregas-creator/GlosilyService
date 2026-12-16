-- Calculadora de cotação, lotes de envio e pagamentos. Só aditiva.

-- 1) Definições internas da equipa (taxas da calculadora). Só a equipa lê e escreve.
create table if not exists public.team_settings (
  key text primary key check (key ~ '^[a-z_]{2,40}$'),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.team_settings enable row level security;
drop policy if exists team_settings_staff_all on public.team_settings;
create policy team_settings_staff_all on public.team_settings for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
revoke all on public.team_settings from anon, authenticated;
grant select, insert, update, delete on public.team_settings to authenticated;

-- 2) Lotes de envio
create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  mode text not null default 'Marítimo' check (mode in ('Aéreo','Marítimo')),
  stage text not null default 'Confirmado' check (stage in
    ('Pedido recebido','Cotação enviada','Confirmado','Em trânsito','Desalfandegamento','Pronto para levantar','Entregue','Cancelado')),
  eta date,
  notes text check (notes is null or char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.shipments enable row level security;
drop policy if exists shipments_staff_all on public.shipments;
create policy shipments_staff_all on public.shipments for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
revoke all on public.shipments from anon, authenticated;
grant select, insert, update, delete on public.shipments to authenticated;
drop trigger if exists shipments_touch on public.shipments;
create trigger shipments_touch before update on public.shipments for each row execute function private.touch();

alter table public.leads
  add column if not exists shipment_id uuid references public.shipments(id) on delete set null,
  add column if not exists quote_detail jsonb;
create index if not exists leads_shipment_idx on public.leads (shipment_id);
drop policy if exists leads_public_insert on public.leads;
create policy leads_public_insert on public.leads for insert to anon
  with check (status = 'Novo' and source = 'site' and notes is null and stage = 'Pedido recebido'
              and public_note is null and quote_amount is null and no_broadcast = false
              and shipment_id is null and quote_detail is null);

-- 3) Pagamentos (sinal, saldo, outros) por pedido
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  kind text not null default 'Sinal' check (kind in ('Sinal','Saldo','Outro')),
  amount numeric(12,2) not null check (amount > 0),
  method text not null default 'M-Pesa' check (method in ('M-Pesa','e-Mola','Transferência','Numerário','Outro')),
  paid_on date not null default current_date,
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists payments_lead_idx on public.payments (lead_id);
alter table public.payments enable row level security;
drop policy if exists payments_staff_all on public.payments;
create policy payments_staff_all on public.payments for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
revoke all on public.payments from anon, authenticated;
grant select, insert, update, delete on public.payments to authenticated;

-- 4) Acompanhamento público: passa a devolver também a data prevista de chegada do lote
drop function if exists public.track_order(text, text);
create function public.track_order(p_code text, p_phone4 text)
returns table (product text, stage text, public_note text, created_at timestamptz, updated_at timestamptz, eta date)
language plpgsql volatile security definer set search_path = public as $$
declare c text := upper(trim(coalesce(p_code, '')));
begin
  delete from public.track_attempts a where a.at < now() - interval '1 day';
  if (select count(*) from public.track_attempts a where a.code = c and a.at > now() - interval '15 minutes') >= 5
     or (select count(*) from public.track_attempts a where a.at > now() - interval '1 minute') >= 60 then
    return;
  end if;
  return query
    select l.product, l.stage, l.public_note, l.created_at, l.updated_at,
           case when l.stage in ('Entregue','Cancelado') then null else s.eta end
    from public.leads l left join public.shipments s on s.id = l.shipment_id
    where l.track_code = c
      and char_length(regexp_replace(coalesce(p_phone4, ''), '\D', '', 'g')) = 4
      and right(regexp_replace(l.phone, '\D', '', 'g'), 4) = regexp_replace(p_phone4, '\D', '', 'g')
    limit 1;
  if not found then insert into public.track_attempts (code) values (c); end if;
end $$;
revoke execute on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated;
