// Importas la conexión que ya configuraste en config/supabase.js
import { supabase } from '../config/supabase';

// A partir de aquí usas las funciones normales (authService, storyService, etc.)
export const storyService = {
  getPublishedFeed: async () => {
    const { data, error } = await supabase
      .from('stories')
      .select('*, profiles(username, avatar_url)')
      .eq('status', 'published');
    if (error) throw error;
    return data;
  },
  deleteOwnStory: async (storyId) => {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Debes iniciar sesión para eliminar una historia.');

    const { data, error } = await supabase
      .from('stories')
      .delete()
      .eq('id', storyId)
      .eq('author_id', user.id)
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('No se encontró la historia o no tienes permiso para eliminarla.');
    return data;
  },
};