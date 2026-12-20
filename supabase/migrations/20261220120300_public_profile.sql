create table public.public_profile (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  headline text,
  introduction text,
  current_focus text,
  social_links jsonb,
  is_published boolean not null default false,
  updated_at timestamptz not null default timezone('utc', now()),
  constraint public_profile_user_id_unique unique (user_id),
  constraint public_profile_social_links_valid
    check (public.is_valid_social_links(social_links))
);

create trigger public_profile_set_updated_at
before update on public.public_profile
for each row
execute function public.set_updated_at();
