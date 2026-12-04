-- Allow authors to see readers' saves on their own stories.
-- Readers can still see their own saved items through saved_items_select_own.
drop policy if exists saved_items_select_story_authors on public.saved_items;
create policy saved_items_select_story_authors on public.saved_items for select
using (
  exists (
    select 1
    from public.stories s
    where s.id = saved_items.story_id
      and s.author_id = auth.uid()
  )
);
