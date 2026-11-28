-- Açık Ofis: istek/şikayet formu için Supabase tablosu
-- Supabase > SQL Editor'a yapıştırıp çalıştır. Sonra index.html içindeki CONFIG'e
-- proje URL'sini ve anon (publishable) anahtarı yaz.

create table if not exists public.geri_bildirim (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  tur text not null check (char_length(tur) <= 40),
  mesaj text not null check (char_length(mesaj) between 5 and 4000),
  iletisim text check (char_length(iletisim) <= 200),
  kategori text check (char_length(kategori) <= 40),
  durum text not null default 'yeni'
);

alter table public.geri_bildirim enable row level security;

-- Ziyaretçiler sadece ekleyebilir; okuyamaz, değiştiremez, silemez.
create policy "herkes ekleyebilir"
  on public.geri_bildirim for insert
  to anon
  with check (durum = 'yeni');
