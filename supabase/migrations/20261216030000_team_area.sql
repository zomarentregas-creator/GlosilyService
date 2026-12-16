-- Área da equipa completa: conteúdos do site, produtos e preços, categorias, fotos,
-- assistência ao cliente e broadcast. Só aditiva: não altera nem apaga dados existentes.

-- 1) Textos e dados do site (topo, faixa de factos, FAQ, opiniões, aviso)
create table if not exists public.site_content (
  key text primary key check (key ~ '^[a-z_]{2,40}$'),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
drop policy if exists site_content_public_read on public.site_content;
create policy site_content_public_read on public.site_content for select to anon, authenticated using (true);
drop policy if exists site_content_staff_write on public.site_content;
create policy site_content_staff_write on public.site_content for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;

-- 2) Produtos (com preços) e categorias
create table if not exists public.products (
  id text primary key check (id ~ '^[a-z0-9-]{2,60}$'),
  name text not null check (char_length(name) between 2 and 120),
  cat text not null default '' check (char_length(cat) <= 60),
  description text not null default '' check (char_length(description) <= 600),
  features text[] not null default '{}',
  colors text[] not null default '{}',
  occasions text[] not null default '{}',
  img text not null default '' check (char_length(img) <= 500),
  imgs text[] not null default '{}',
  stock boolean not null default false,
  price_from numeric(12,2) check (price_from is null or price_from >= 0),
  price_to numeric(12,2) check (price_to is null or price_to >= 0),
  price_is_min boolean not null default false,
  en jsonb not null default '{}'::jsonb,
  visible boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  name_en text not null default '' check (char_length(name_en) <= 60),
  img text not null default '' check (char_length(img) <= 500),
  credit_name text not null default '' check (char_length(credit_name) <= 80),
  credit_user text not null default '' check (credit_user ~ '^[A-Za-z0-9_-]{0,60}$'),
  visible boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.products enable row level security;
alter table public.categories enable row level security;
drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products for select to anon, authenticated
  using (visible or (select private.is_staff()));
drop policy if exists products_staff_write on public.products;
create policy products_staff_write on public.products for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
drop policy if exists categories_public_read on public.categories;
create policy categories_public_read on public.categories for select to anon, authenticated
  using (visible or (select private.is_staff()));
drop policy if exists categories_staff_write on public.categories;
create policy categories_staff_write on public.categories for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
revoke all on public.products, public.categories from anon, authenticated;
grant select on public.products, public.categories to anon, authenticated;
grant insert, update, delete on public.products, public.categories to authenticated;

-- 3) Pedidos de assistência feitos pelo site
create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  phone text not null check (char_length(phone) between 6 and 30),
  track_code text check (track_code is null or track_code ~ '^GLS-[A-Z0-9]{6}$'),
  topic text not null default 'Outro' check (topic in ('Estado do pedido','Pagamento','Entrega','Produto com problema','Outro')),
  message text not null check (char_length(message) between 3 and 2000),
  status text not null default 'Aberto' check (status in ('Aberto','Respondido','Resolvido')),
  staff_note text check (staff_note is null or char_length(staff_note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists support_requests_created_idx on public.support_requests (created_at desc);
alter table public.support_requests enable row level security;
drop policy if exists support_public_insert on public.support_requests;
create policy support_public_insert on public.support_requests for insert to anon, authenticated
  with check (status = 'Aberto' and staff_note is null);
drop policy if exists support_staff_all on public.support_requests;
create policy support_staff_all on public.support_requests for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
revoke all on public.support_requests from anon, authenticated;
grant insert on public.support_requests to anon, authenticated;
grant select, update, delete on public.support_requests to authenticated;

create or replace function private.throttle_support()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not coalesce((select private.is_staff()), false) then
    if (select count(*) from public.support_requests where phone = new.phone and created_at > now() - interval '1 hour') >= 3
       or (select count(*) from public.support_requests where created_at > now() - interval '1 minute') >= 20 then
      raise exception 'Demasiados pedidos. Tente mais tarde.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists support_throttle on public.support_requests;
create trigger support_throttle before insert on public.support_requests for each row execute function private.throttle_support();

-- 4) Broadcast: mensagens preparadas para vários clientes (o envio é feito pela equipa, um a um, no WhatsApp)
create table if not exists public.broadcasts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  message text not null check (char_length(message) between 1 and 2000),
  audience jsonb not null default '{}'::jsonb,
  recipients uuid[] not null default '{}',
  sent uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.broadcasts enable row level security;
drop policy if exists broadcasts_staff_all on public.broadcasts;
create policy broadcasts_staff_all on public.broadcasts for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
revoke all on public.broadcasts from anon, authenticated;
grant select, insert, update, delete on public.broadcasts to authenticated;

-- 5) Pedidos: valor cotado, tipo de envio e "não quer divulgação"
alter table public.leads
  add column if not exists quote_amount numeric(12,2) check (quote_amount is null or quote_amount >= 0),
  add column if not exists shipping text check (shipping is null or shipping in ('Aéreo','Marítimo')),
  add column if not exists no_broadcast boolean not null default false;
drop policy if exists leads_public_insert on public.leads;
create policy leads_public_insert on public.leads for insert to anon
  with check (status = 'Novo' and source = 'site' and notes is null and stage = 'Pedido recebido'
              and public_note is null and quote_amount is null and no_broadcast = false);

-- 6) updated_at automático
create or replace function private.touch()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products for each row execute function private.touch();
drop trigger if exists site_content_touch on public.site_content;
create trigger site_content_touch before update on public.site_content for each row execute function private.touch();
drop trigger if exists support_touch on public.support_requests;
create trigger support_touch before update on public.support_requests for each row execute function private.touch();
drop trigger if exists broadcasts_touch on public.broadcasts;
create trigger broadcasts_touch before update on public.broadcasts for each row execute function private.touch();

-- 7) Fotos do site (Storage): leitura pública, escrita só da equipa
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site', 'site', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists site_images_staff_insert on storage.objects;
create policy site_images_staff_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'site' and (select private.is_staff()));
drop policy if exists site_images_staff_update on storage.objects;
create policy site_images_staff_update on storage.objects for update to authenticated
  using (bucket_id = 'site' and (select private.is_staff()));
drop policy if exists site_images_staff_delete on storage.objects;
create policy site_images_staff_delete on storage.objects for delete to authenticated
  using (bucket_id = 'site' and (select private.is_staff()));

-- 8) Leitura pública sem chamar is_staff() (o visitante anónimo não pode executar essa função)
drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products for select to anon using (visible);
create policy products_auth_read on public.products for select to authenticated using (visible or (select private.is_staff()));
drop policy if exists categories_public_read on public.categories;
create policy categories_public_read on public.categories for select to anon using (visible);
create policy categories_auth_read on public.categories for select to authenticated using (visible or (select private.is_staff()));
