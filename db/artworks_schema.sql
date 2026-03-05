
-- 创建 artworks 表
create table if not exists artworks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  algo_type text not null, -- 算法类型，如 'flow_field', 'recursive_tree'
  params jsonb not null, -- 存储具体的参数配置
  image_url text, -- 缩略图地址 (可选)
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 开启行级安全 (RLS)
alter table artworks enable row level security;

-- 策略：允许所有人查看作品
create policy "Artworks are viewable by everyone"
  on artworks for select
  using ( true );

-- 策略：允许用户创建自己的作品
create policy "Users can insert their own artworks"
  on artworks for insert
  with check ( auth.uid() = user_id );

-- 策略：允许用户更新自己的作品
create policy "Users can update their own artworks"
  on artworks for update
  using ( auth.uid() = user_id );

-- 策略：允许用户删除自己的作品
create policy "Users can delete their own artworks"
  on artworks for delete
  using ( auth.uid() = user_id );
