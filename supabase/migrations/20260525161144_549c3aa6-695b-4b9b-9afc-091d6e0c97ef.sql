
-- PROFILES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text,
  bio text,
  avatar_url text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "Profiles are viewable by everyone" on public.profiles for select using (true);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  uname text;
begin
  uname := coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1));
  -- Ensure uniqueness
  while exists(select 1 from public.profiles where username = uname) loop
    uname := uname || floor(random()*1000)::text;
  end loop;
  insert into public.profiles(id, username, display_name)
  values (new.id, uname, coalesce(new.raw_user_meta_data->>'display_name', uname));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- PINS
create table public.pins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  image_url text not null,
  category text,
  created_at timestamptz not null default now()
);
alter table public.pins enable row level security;
create policy "Pins viewable by all" on public.pins for select using (true);
create policy "Users insert own pins" on public.pins for insert with check (auth.uid() = user_id);
create policy "Users update own pins" on public.pins for update using (auth.uid() = user_id);
create policy "Users delete own pins" on public.pins for delete using (auth.uid() = user_id);
create index pins_created_idx on public.pins (created_at desc);
create index pins_category_idx on public.pins (category);

-- LIKES
create table public.likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  pin_id uuid not null references public.pins(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, pin_id)
);
alter table public.likes enable row level security;
create policy "Likes viewable by all" on public.likes for select using (true);
create policy "Users insert own likes" on public.likes for insert with check (auth.uid() = user_id);
create policy "Users delete own likes" on public.likes for delete using (auth.uid() = user_id);

-- SAVES
create table public.saves (
  user_id uuid not null references public.profiles(id) on delete cascade,
  pin_id uuid not null references public.pins(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, pin_id)
);
alter table public.saves enable row level security;
create policy "Saves viewable by all" on public.saves for select using (true);
create policy "Users insert own saves" on public.saves for insert with check (auth.uid() = user_id);
create policy "Users delete own saves" on public.saves for delete using (auth.uid() = user_id);

-- COMMENTS
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  pin_id uuid not null references public.pins(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
alter table public.comments enable row level security;
create policy "Comments viewable by all" on public.comments for select using (true);
create policy "Users insert own comments" on public.comments for insert with check (auth.uid() = user_id);
create policy "Users delete own comments" on public.comments for delete using (auth.uid() = user_id);
create index comments_pin_idx on public.comments(pin_id, created_at desc);

-- STORAGE BUCKET
insert into storage.buckets (id, name, public) values ('pins', 'pins', true) on conflict (id) do nothing;
create policy "Pin images public read" on storage.objects for select using (bucket_id = 'pins');
create policy "Auth users upload pins" on storage.objects for insert
  with check (bucket_id = 'pins' and auth.role() = 'authenticated');
create policy "Owners delete pin images" on storage.objects for delete
  using (bucket_id = 'pins' and owner = auth.uid());
