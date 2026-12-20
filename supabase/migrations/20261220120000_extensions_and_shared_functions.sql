-- Shared helpers for Life OS schema constraints and timestamps.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function public.is_valid_iana_timezone(tz text)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from pg_timezone_names
    where name = tz
  );
$$;

create or replace function public.is_valid_social_links(links jsonb)
returns boolean
language plpgsql
immutable
as $$
declare
  item jsonb;
begin
  if links is null then
    return true;
  end if;

  if jsonb_typeof(links) <> 'array' then
    return false;
  end if;

  for item in
    select value
    from jsonb_array_elements(links)
  loop
    if jsonb_typeof(item) <> 'object' then
      return false;
    end if;

    if coalesce(btrim(item ->> 'platform'), '') = ''
      or coalesce(btrim(item ->> 'label'), '') = ''
      or coalesce(btrim(item ->> 'url'), '') = '' then
      return false;
    end if;

    if (item ->> 'url') !~ '^https://[^[:space:]]+$' then
      return false;
    end if;
  end loop;

  return true;
end;
$$;
