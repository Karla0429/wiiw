import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Switch, Alert, ActivityIndicator, ScrollView, Modal } from 'react-native';
import { supabase } from '../config/supabase';
import { centeredWebContent } from '../config/layout';
import { useAppStyles, useAppTheme } from '../context/AppThemeContext';
import BackButton from '../components/BackButton';

export default function ChapterEditScreen({ navigation, route }) {
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);
  const storyId = route?.params?.storyId || route?.params?.story_id;
  const [chapterNumber, setChapterNumber] = useState('1');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [allowComments, setAllowComments] = useState(true);
  const [chapters, setChapters] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(route?.params?.notice || '');
  const [errorNotice, setErrorNotice] = useState('');
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [successToast, setSuccessToast] = useState(null);

  useEffect(() => {
    if (!successToast) return undefined;
    const timeout = setTimeout(() => setSuccessToast(null), 2000);
    return () => clearTimeout(timeout);
  }, [successToast]);

  const refreshChapters = useCallback(async () => {
    if (!storyId) return [];
    const { data, error } = await supabase
      .from('chapters')
      .select('*')
      .eq('story_id', storyId)
      .order('chapter_number', { ascending: true });
    if (error) {
      setErrorNotice(`No se pudieron cargar los capítulos: ${error.message}`);
      Alert.alert('Error', `No se pudieron cargar los capítulos: ${error.message}`);
      return null;
    }

    const list = data || [];
    setChapters(list);
    setChapterNumber(String(list.reduce((max, chapter) => Math.max(max, chapter.chapter_number || 0), 0) + 1));
    return list;
  }, [storyId]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      refreshChapters();
    }, 0);
    return () => clearTimeout(timeout);
  }, [refreshChapters]);

  const resetForm = (chapterList = chapters) => {
    setEditingId(null);
    setChapterNumber(String(chapterList.reduce((max, chapter) => Math.max(max, chapter.chapter_number || 0), 0) + 1));
    setTitle('');
    setContent('');
    setAllowComments(true);
  };

  const loadChapter = (chapter) => {
    setNotice('');
    setErrorNotice('');
    setEditingId(chapter.id);
    setChapterNumber(String(chapter.chapter_number || 1));
    setTitle(chapter.title || '');
    setContent(chapter.content || '');
    setAllowComments(chapter.allow_comments !== false);
  };

  const requestPublish = () => {
    setErrorNotice('');
    if (!storyId) {
      const message = 'No se encontró la historia para guardar el capítulo.';
      setErrorNotice(message);
      Alert.alert('Error', message);
      return;
    }
    if (!content.trim()) {
      const message = 'El contenido es obligatorio.';
      setErrorNotice(message);
      Alert.alert('Error', message);
      return;
    }

    const number = Number(chapterNumber);
    if (!Number.isInteger(number) || number < 1) {
      const message = 'El número de capítulo debe ser un entero mayor que cero.';
      setErrorNotice(message);
      Alert.alert('Error', message);
      return;
    }

    setConfirmVisible(true);
  };

  const publishChapter = async () => {
    setConfirmVisible(false);
    setLoading(true);
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error('Debes iniciar sesión para guardar capítulos.');

      const { data: ownedStory, error: storyError } = await supabase
        .from('stories')
        .select('id')
        .eq('id', storyId)
        .eq('author_id', user.id)
        .maybeSingle();
      if (storyError) throw storyError;
      if (!ownedStory) throw new Error('Solo el creador de la historia puede guardar sus capítulos.');

      const number = Number(chapterNumber);
      const payload = {
        story_id: storyId,
        chapter_number: number,
        title: title.trim(),
        content: content.trim(),
        allow_comments: allowComments,
        status: 'published',
      };

      let savedChapter;
      if (editingId) {
        const { data, error } = await supabase
          .from('chapters')
          .update(payload)
          .eq('id', editingId)
          .eq('story_id', storyId)
          .select('*')
          .maybeSingle();
        if (error) throw error;
        if (!data) throw new Error('No se encontró el capítulo para actualizar.');
        savedChapter = data;
      } else {
        const { data, error } = await supabase
          .from('chapters')
          .insert(payload)
          .select('*')
          .single();
        if (error) throw error;
        savedChapter = data;
      }

      const updatedChapters = [
        ...chapters.filter((chapter) => chapter.id !== savedChapter.id),
        savedChapter,
      ].sort((first, second) => first.chapter_number - second.chapter_number);
      setChapters(updatedChapters);
      resetForm(updatedChapters);
      setNotice('');
      setErrorNotice('');
      setSuccessToast({ id: Date.now(), message: 'Capítulo publicado' });
    } catch (err) {
      const message = err.message || 'No se pudo publicar el capítulo.';
      setErrorNotice(message);
      Alert.alert('Error', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.title}>Editor de Capítulos</Text>
        {notice ? <Text style={styles.notice} accessibilityLiveRegion="polite">{notice}</Text> : null}
        {errorNotice ? <Text style={styles.errorNotice} accessibilityLiveRegion="assertive">{errorNotice}</Text> : null}

        {chapters.length ? (
          <View style={styles.chaptersList}>
            {chapters.map((chapter) => (
              <TouchableOpacity
                key={chapter.id}
                style={[styles.chapterItem, editingId === chapter.id && styles.chapterItemActive]}
                onPress={() => loadChapter(chapter)}
              >
                <Text style={styles.chapterTitle}>Capítulo {chapter.chapter_number}</Text>
                <Text style={styles.chapterSubtitle}>{chapter.title || 'Sin título'}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
        <TouchableOpacity style={styles.newChapterButton} onPress={() => { setNotice(''); setErrorNotice(''); resetForm(); }}>
          <Text style={styles.newChapterText}>+ Agregar capítulo</Text>
        </TouchableOpacity>

        <TextInput style={styles.input} placeholder="N° Capítulo" placeholderTextColor={colors.muted} value={chapterNumber} onChangeText={setChapterNumber} keyboardType="numeric" />
        <TextInput style={styles.input} placeholder="Título del capítulo" placeholderTextColor={colors.muted} value={title} onChangeText={setTitle} />
        <TextInput style={[styles.input, { minHeight: 220, textAlignVertical: 'top' }]} placeholder="Contenido..." placeholderTextColor={colors.muted} value={content} onChangeText={setContent} multiline />
        <View style={styles.row}>
          <Text style={styles.label}>Permitir comentarios</Text>
          <Switch value={allowComments} onValueChange={setAllowComments} thumbColor={colors.white} trackColor={{ false: colors.border, true: colors.accent }} />
        </View>
        <TouchableOpacity style={styles.btn} onPress={requestPublish} disabled={loading}>
          {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.btnText}>{editingId ? 'Guardar y publicar cambios' : 'Publicar capítulo'}</Text>}
        </TouchableOpacity>
      </ScrollView>

      {successToast ? (
        <View style={styles.toastContainer} pointerEvents="none">
          <Text style={styles.toastText} accessibilityLiveRegion="polite">{successToast.message}</Text>
        </View>
      ) : null}

      <Modal
        visible={confirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!loading) setConfirmVisible(false);
        }}
      >
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmDialog} accessibilityViewIsModal>
            <Text style={styles.confirmTitle}>{editingId ? 'Publicar cambios' : 'Publicar capítulo'}</Text>
            <Text style={styles.confirmMessage}>
              ¿Quieres guardar y publicar el capítulo {chapterNumber} en esta historia?
            </Text>
            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={[styles.confirmButton, styles.cancelButton]}
                onPress={() => setConfirmVisible(false)}
                disabled={loading}
                accessibilityRole="button"
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmButton, styles.publishButton]}
                onPress={publishChapter}
                disabled={loading}
                accessibilityRole="button"
              >
                <Text style={styles.publishText}>Sí, publicar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, flexGrow: 1, ...centeredWebContent(900) },
  title: { color: colors.text, fontSize: 22, fontWeight: 'bold', marginBottom: 12 },
  notice: { color: colors.accent, backgroundColor: colors.accentSoft, padding: 12, borderRadius: 8, marginBottom: 12 },
  errorNotice: { color: colors.text, backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.accent, padding: 12, borderRadius: 8, marginBottom: 12 },
  chaptersList: { gap: 8, marginBottom: 12 },
  chapterItem: { backgroundColor: colors.surface, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  chapterItemActive: { borderColor: colors.accent },
  chapterTitle: { color: colors.accent, fontWeight: 'bold' },
  chapterSubtitle: { color: colors.text, marginTop: 3 },
  newChapterButton: { backgroundColor: colors.accentSoft, padding: 10, borderRadius: 8, alignItems: 'center', marginBottom: 12 },
  newChapterText: { color: colors.accent, fontWeight: '600' },
  input: { backgroundColor: colors.surface, color: colors.text, borderRadius: 8, padding: 12, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  label: { color: colors.text },
  btn: { backgroundColor: colors.accent, padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: colors.white, fontWeight: 'bold' },
  confirmOverlay: { flex: 1, backgroundColor: colors.scrim, justifyContent: 'center', alignItems: 'center', padding: 20 },
  confirmDialog: { width: '100%', maxWidth: 460, backgroundColor: colors.background, borderRadius: 12, padding: 20 },
  confirmTitle: { color: colors.text, fontSize: 20, fontWeight: 'bold', marginBottom: 12 },
  confirmMessage: { color: colors.text, lineHeight: 22 },
  confirmActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 22 },
  confirmButton: { minWidth: 110, minHeight: 42, borderRadius: 8, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  cancelButton: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  cancelText: { color: colors.text, fontWeight: '600' },
  publishButton: { backgroundColor: colors.accent },
  publishText: { color: colors.white, fontWeight: '600' },
  toastContainer: { position: 'absolute', left: 0, right: 0, bottom: 24, alignItems: 'center' },
  toastText: { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10, overflow: 'hidden' },
});
