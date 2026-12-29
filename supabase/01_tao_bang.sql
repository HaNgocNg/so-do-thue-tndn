-- Chạy file này trước, trong Supabase > SQL Editor.

-- Bảng 1: văn bản pháp luật
create table if not exists public.documents (
  code       text primary key,
  sort       int  not null,
  name       text not null,
  short      text not null,
  in_project boolean not null default false,
  summary    text,
  url        text
);

-- Bảng 2: các nhánh của các sơ đồ. parent_id trỏ về nhánh cha.
create table if not exists public.nodes (
  id        text primary key,
  map       text not null,
  parent_id text references public.nodes(id) on delete cascade,
  sort      int  not null,
  sign      text,
  title     text not null,
  formula   text,
  form      text,
  law       jsonb not null default '[]',
  example   text,
  note      text,
  links     text[] not null default '{}'
);

-- Tên gốc tiếng Việt của nhánh. Viết riêng để chạy lại được trên bảng đã tạo từ bản cũ.
alter table public.nodes add column if not exists title_vi text;
-- Bản cũ chỉ cho phép 2 sơ đồ thuế TNDN. Bỏ giới hạn đó để thêm được VAT và sắc thuế khác.
alter table public.nodes drop constraint if exists nodes_map_check;

-- Bảng 3: ghi chú riêng, mỗi người một ghi chú cho mỗi nhánh
create table if not exists public.notes (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  node_id    text not null references public.nodes(id) on delete cascade,
  content    text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, node_id)
);

-- Row Level Security: bật lên thì mặc định không ai đọc được gì, sau đó mở từng quyền.
alter table public.documents enable row level security;
alter table public.nodes     enable row level security;
alter table public.notes     enable row level security;

grant select on public.documents, public.nodes to anon, authenticated;
grant select, insert, update, delete on public.notes to authenticated;

drop policy if exists "ai cũng đọc văn bản" on public.documents;
create policy "ai cũng đọc văn bản" on public.documents for select to anon, authenticated using (true);

drop policy if exists "ai cũng đọc sơ đồ" on public.nodes;
create policy "ai cũng đọc sơ đồ" on public.nodes for select to anon, authenticated using (true);

-- Ghi chú: chỉ chủ nhân được đọc và sửa. Không có policy cho anon nên người lạ không thấy gì.
drop policy if exists "ghi chú của ai người đó dùng" on public.notes;
create policy "ghi chú của ai người đó dùng" on public.notes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
