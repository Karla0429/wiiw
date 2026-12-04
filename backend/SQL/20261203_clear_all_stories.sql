-- Run in the Supabase SQL Editor for the intended project.
-- Deletes every story; related chapters, likes, comments, and saved items
-- are removed by their ON DELETE CASCADE constraints. Profiles and ideas remain.
begin;

delete from public.stories;

commit;

select count(*) as remaining_stories from public.stories;
