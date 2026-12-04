import { supabase } from '../config/supabase';

export async function getReceivedStoryActivity(userId, knownStories) {
  let stories = knownStories;
  if (!stories) {
    const { data, error } = await supabase
      .from('stories')
      .select('id, title')
      .eq('author_id', userId);
    if (error) throw error;
    stories = data || [];
  }

  const counts = stories.reduce((result, story) => {
    result[story.id] = { likes: 0, saves: 0, comments: 0 };
    return result;
  }, {});
  const storyIds = stories.map((story) => story.id);
  if (!storyIds.length) return { stories, activities: [], counts };

  const storyTitles = stories.reduce((result, story) => {
    result[story.id] = story.title || 'Historia sin título';
    return result;
  }, {});

  const { data: chapters, error: chaptersError } = await supabase
    .from('chapters')
    .select('id, story_id')
    .in('story_id', storyIds);
  if (chaptersError) throw chaptersError;

  const chapterStories = (chapters || []).reduce((result, chapter) => {
    result[chapter.id] = chapter.story_id;
    return result;
  }, {});
  const chapterIds = Object.keys(chapterStories);
  const loadComments = (column, ids) => supabase
    .from('comments')
    .select('id, user_id, story_id, chapter_id, content, comment_text, created_at, profiles(username)')
    .in(column, ids)
    .neq('user_id', userId)
    .order('created_at', { ascending: false });

  const commentQueries = [loadComments('story_id', storyIds)];
  if (chapterIds.length) commentQueries.push(loadComments('chapter_id', chapterIds));

  const [likesResult, savesResult, ...commentResults] = await Promise.all([
    supabase
      .from('likes')
      .select('id, user_id, story_id, created_at, profiles(username)')
      .in('story_id', storyIds)
      .neq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('saved_items')
      .select('id, user_id, story_id, created_at, profiles(username)')
      .in('story_id', storyIds)
      .neq('user_id', userId)
      .order('created_at', { ascending: false }),
    ...commentQueries,
  ]);

  if (likesResult.error) throw likesResult.error;
  if (savesResult.error) throw savesResult.error;
  commentResults.forEach((result) => {
    if (result.error) throw result.error;
  });

  const activities = [];
  const addActivity = (item, type, storyId, content = '') => {
    if (!storyId || !counts[storyId]) return;
    if (type === 'like') counts[storyId].likes += 1;
    if (type === 'save') counts[storyId].saves += 1;
    if (type === 'comment') counts[storyId].comments += 1;
    activities.push({
      id: `${type}-${item.id}`,
      type,
      storyId,
      storyTitle: storyTitles[storyId],
      userName: item.profiles?.username || 'Un lector',
      content,
      createdAt: item.created_at,
    });
  };

  (likesResult.data || []).forEach((like) => addActivity(like, 'like', like.story_id));
  (savesResult.data || []).forEach((savedItem) => addActivity(savedItem, 'save', savedItem.story_id));

  const commentsById = new Map();
  commentResults.forEach((result) => {
    (result.data || []).forEach((comment) => commentsById.set(comment.id, comment));
  });
  commentsById.forEach((comment) => {
    const storyId = comment.story_id || chapterStories[comment.chapter_id];
    addActivity(comment, 'comment', storyId, comment.content || comment.comment_text || '');
  });

  activities.sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt));
  return { stories, activities, counts };
}
