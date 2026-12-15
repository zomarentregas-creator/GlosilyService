-- Correcção sugerida pelo verificador de segurança do Supabase: fixar o search_path da função.
alter function public.gen_track_code() set search_path = public, pg_temp;
