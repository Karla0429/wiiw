import React, { useEffect, useState } from 'react';
import { Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator, Image, View } from 'react-native';
import { supabase } from '../config/supabase';
import { centeredWebContent } from '../config/layout';
import { useAppStyles, useAppTheme } from '../context/AppThemeContext';
import { selectImage, uploadImage } from '../services/imageUpload';
import { parseCharacters, serializeCharacters } from '../utils/characters';
import BackButton from '../components/BackButton';

export default function StoryFormScreen({ navigation, route }) {
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);
  const storyId = route?.params?.storyId || route?.params?.story_id;
  const isEditing = !!storyId;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('');
  const [language, setLanguage] = useState('');
  const [characters, setCharacters] = useState(['']);
  const [audience, setAudience] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [fetching, setFetching] = useState(isEditing);
  const [uploadingCover, setUploadingCover] = useState(false);

  useEffect(() => {
    if (!storyId) return;

    const loadStory = async () => {
      const { data, error } = await supabase.from('stories').select('*').eq('id', storyId).maybeSingle();
      if (error) {
        Alert.alert('Error', `No se pudo cargar la historia: ${error.message}`);
        setFetching(false);
        return;
      }
      if (data) {
        setTitle(data.title || '');
        setDescription(data.description || '');
        setGenre(data.genre || '');
        setLanguage(data.language || '');
        setCharacters(parseCharacters(data.characters));
        setAudience(data.audience || '');
        setCoverUrl(data.cover_url || '');
      }
      setFetching(false);
    };

    loadStory();
  }, [storyId]);

  const pickImage = async () => {
    try {
      const asset = await selectImage();
      if (!asset) return;
      setUploadingCover(true);
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (!user) throw new Error('Debes iniciar sesión para subir una portada.');
      const publicUrl = await uploadImage({
        bucket: 'covers',
        path: `${user.id}/cover_${Date.now()}`,
        asset,
      });
      setCoverUrl(publicUrl);
    } catch (err) {
      Alert.alert('Error', `No se pudo subir la portada: ${err.message}`);
    } finally {
      setUploadingCover(false);
    }
  };

  const updateCharacter = (index, value) => {
    setCharacters((current) => current.map((character, characterIndex) => (
      characterIndex === index ? value : character
    )));
  };

  const addCharacter = () => setCharacters((current) => [...current, '']);

  const removeCharacter = (index) => {
    setCharacters((current) => current.filter((_, characterIndex) => characterIndex !== index));
  };

  const save = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'El título es obligatorio');
      return;
    }
    setLoading(true);
    try {
      const metadata = {
        title,
        description,
        genre,
        language,
        characters: serializeCharacters(characters),
        audience,
        cover_url: coverUrl,
      };

      if (isEditing) {
        const { error } = await supabase.from('stories').update(metadata).eq('id', storyId);
        if (error) throw error;
        Alert.alert('Guardado', 'Metadatos actualizados');
        navigation.goBack();
      } else {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!user) throw new Error('Debes iniciar sesión para crear una historia.');
        const { data, error } = await supabase.from('stories').insert({
          ...metadata,
          author_id: user.id,
          status: 'draft',
        }).select().single();
        if (error) throw error;
        navigation.navigate('ChapterEdit', {
          storyId: data.id,
          story_id: data.id,
          notice: 'Historia creada correctamente. Ya puedes agregar sus capítulos.',
        });
      }
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const publishStory = async () => {
    if (!storyId) {
      Alert.alert('Error', 'Guarda la historia antes de publicarla.');
      return;
    }
    if (!title.trim()) {
      Alert.alert('Error', 'El título es obligatorio');
      return;
    }

    setPublishing(true);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error('Debes iniciar sesión.');

      const { data, error } = await supabase
        .from('stories')
        .update({
          title,
          description,
          genre,
          language,
          characters: serializeCharacters(characters),
          audience,
          cover_url: coverUrl,
          status: 'published',
        })
        .eq('id', storyId)
        .eq('author_id', user.id)
        .select('id')
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('No se encontró la historia o no tienes permiso para publicarla.');

      Alert.alert('Publicado', 'Tu historia ahora es visible para todos.');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', `No se pudo publicar la historia: ${error.message}`);
    } finally {
      setPublishing(false);
    }
  };

  if (fetching) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <BackButton onPress={() => navigation.goBack()} />
        <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <BackButton onPress={() => navigation.goBack()} />
      <Text style={styles.title}>{isEditing ? 'Editar Metadatos' : 'Metadatos de la Historia'}</Text>
      <TextInput style={styles.input} placeholder="Título" placeholderTextColor={colors.muted} value={title} onChangeText={setTitle} />
      <TextInput style={[styles.input, { height: 80 }]} placeholder="Descripción" placeholderTextColor={colors.muted} value={description} onChangeText={setDescription} multiline />
      <TextInput style={styles.input} placeholder="Género" placeholderTextColor={colors.muted} value={genre} onChangeText={setGenre} />
      <TextInput style={styles.input} placeholder="Idioma" placeholderTextColor={colors.muted} value={language} onChangeText={setLanguage} />
      <View style={styles.charactersSection}>
        <Text style={styles.fieldLabel}>Personajes</Text>
        {characters.map((character, index) => (
          <View key={`character-${index}`} style={styles.characterRow}>
            <TextInput
              style={[styles.input, styles.characterInput]}
              placeholder={`Personaje ${index + 1}`}
              placeholderTextColor={colors.muted}
              value={character}
              onChangeText={(value) => updateCharacter(index, value)}
              accessibilityLabel={`Personaje ${index + 1}`}
            />
            <TouchableOpacity
              style={styles.removeCharacterButton}
              onPress={() => removeCharacter(index)}
              accessibilityRole="button"
              accessibilityLabel={`Quitar personaje ${index + 1}`}
            >
              <Text style={styles.btnText}>Quitar</Text>
            </TouchableOpacity>
          </View>
        ))}
        <TouchableOpacity
          style={styles.addCharacterButton}
          onPress={addCharacter}
          accessibilityRole="button"
        >
          <Text style={styles.btnText}>+ Agregar personaje</Text>
        </TouchableOpacity>
      </View>
      <TextInput style={styles.input} placeholder="Audiencia Objetiva" placeholderTextColor={colors.muted} value={audience} onChangeText={setAudience} />
      <TouchableOpacity style={styles.btn} onPress={pickImage} disabled={uploadingCover || loading || publishing}>
        {uploadingCover ? (
          <ActivityIndicator color={colors.accent} />
        ) : (
          <Text style={styles.btnText}>{coverUrl ? 'Cambiar Portada' : 'Cargar Portada'}</Text>
        )}
      </TouchableOpacity>
      {coverUrl ? <Image source={{ uri: coverUrl }} style={styles.coverPreview} /> : null}
      <TouchableOpacity style={[styles.btn, { backgroundColor: colors.accent, marginTop: 12 }]} onPress={save} disabled={loading || uploadingCover || publishing}>
        {loading ? <ActivityIndicator color={colors.white} /> : <Text style={[styles.btnText, { color: colors.white }]}>{isEditing ? 'Guardar cambios' : 'Guardar y agregar capítulos'}</Text>}
      </TouchableOpacity>
      {isEditing ? (
        <TouchableOpacity style={styles.btn} onPress={publishStory} disabled={loading || uploadingCover || publishing}>
          {publishing ? <ActivityIndicator color={colors.accent} /> : <Text style={styles.btnText}>Guardar y publicar</Text>}
        </TouchableOpacity>
      ) : null}
    </ScrollView>
  );
}

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, ...centeredWebContent(840) },
  title: { color: colors.text, fontSize: 22, fontWeight: 'bold', marginBottom: 16 },
  input: { backgroundColor: colors.surface, color: colors.text, borderRadius: 8, padding: 12, marginBottom: 12 },
  charactersSection: { marginBottom: 12 },
  fieldLabel: { color: colors.text, fontSize: 14, fontWeight: '600', marginBottom: 8 },
  characterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  characterInput: { flex: 1, marginBottom: 8 },
  removeCharacterButton: { backgroundColor: colors.accentSoft, borderRadius: 8, padding: 12, marginBottom: 8 },
  addCharacterButton: { backgroundColor: colors.accentSoft, padding: 12, borderRadius: 8, alignItems: 'center' },
  btn: { backgroundColor: colors.accentSoft, padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: colors.accent },
  coverPreview: { width: '100%', height: 180, borderRadius: 8, marginTop: 12 },
});
