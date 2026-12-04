import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../config/supabase';
import { centeredWebContent } from '../config/layout';
import { useAppStyles, useAppTheme } from '../context/AppThemeContext';
import { getReceivedStoryActivity } from '../services/storyEngagement';
import BackButton from '../components/BackButton';

const ACTIVITY_TYPES = {
  likes: 'like',
  saved: 'save',
  comments: 'comment',
};

const EMPTY_MESSAGES = {
  likes: 'Aún no han dado me gusta a tus historias.',
  saved: 'Aún no han guardado tus historias.',
  comments: 'Aún no han comentado tus historias.',
};

export default function ActivityScreen({ navigation }) {
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);
  const [tab, setTab] = useState('likes');
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;
    const loadUser = async () => {
      const { data: { user: currentUser }, error } = await supabase.auth.getUser();
      if (!active) return;
      if (error) {
        setErrorMessage(`No se pudo cargar la actividad: ${error.message}`);
        setLoading(false);
        Alert.alert('Error', `No se pudo cargar la actividad: ${error.message}`);
        return;
      }
      setUser(currentUser);
      if (!currentUser) setLoading(false);
    };
    loadUser();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;

    const load = async () => {
      setLoading(true);
      setErrorMessage('');
      try {
        const result = await getReceivedStoryActivity(user.id);
        if (active) {
          setActivities(result.activities.filter((item) => item.type === ACTIVITY_TYPES[tab]));
        }
      } catch (error) {
        if (active) {
          setActivities([]);
          setErrorMessage(`No se pudo cargar la actividad: ${error.message}`);
          Alert.alert('Error', `No se pudo cargar la actividad: ${error.message}`);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [tab, user]);

  const getActivityText = (item) => {
    if (item.type === 'like') return 'le dio me gusta a tu historia';
    if (item.type === 'save') return 'guardó tu historia';
    return 'comentó tu historia';
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <BackButton onPress={() => navigation.goBack()} />
        </View>
        <Text style={styles.title}>Actividad de mis historias</Text>
        <View style={styles.tabs}>
          <TouchableOpacity style={[styles.tab, tab === 'likes' && styles.tabActive]} onPress={() => setTab('likes')}>
            <Text style={styles.tabText}>Likes recibidos</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.tab, tab === 'saved' && styles.tabActive]} onPress={() => setTab('saved')}>
            <Text style={styles.tabText}>Guardados</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.tab, tab === 'comments' && styles.tabActive]} onPress={() => setTab('comments')}>
            <Text style={styles.tabText}>Comentarios</Text>
          </TouchableOpacity>
        </View>
        {loading ? <ActivityIndicator color={colors.accent} style={styles.loading} /> : null}
        {!loading && errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
        {!loading && !errorMessage && activities.length === 0 ? (
          <Text style={styles.empty}>{EMPTY_MESSAGES[tab]}</Text>
        ) : null}
        {!loading && !errorMessage && activities.length > 0 ? (
          <FlatList
            data={activities}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.activityList}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.item}
                onPress={() => navigation.navigate('ReadStory', { storyId: item.storyId })}
                accessibilityRole="button"
              >
                <Text style={styles.itemText}>
                  <Text style={styles.actor}>{item.userName}</Text>
                  {` ${getActivityText(item)}`}
                </Text>
                <Text style={styles.storyTitle}>{item.storyTitle}</Text>
                {item.content ? <Text style={styles.commentText}>{item.content}</Text> : null}
                <Text style={styles.date}>{new Date(item.createdAt).toLocaleString()}</Text>
              </TouchableOpacity>
            )}
          />
        ) : null}
      </View>
    </View>
  );
}

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, ...centeredWebContent(960) },
  header: { paddingHorizontal: 16, paddingTop: 8 },
  title: { color: colors.text, fontSize: 24, fontWeight: 'bold', padding: 16 },
  tabs: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', paddingHorizontal: 16, gap: 8 },
  tab: { backgroundColor: colors.surface, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center', borderRadius: 8 },
  tabActive: { backgroundColor: colors.accentSoft },
  tabText: { color: colors.text },
  loading: { marginTop: 32 },
  empty: { color: colors.muted, textAlign: 'center', padding: 24 },
  error: { color: colors.text, backgroundColor: colors.accentSoft, margin: 16, padding: 14, borderRadius: 8 },
  activityList: { padding: 16 },
  item: { backgroundColor: colors.surface, padding: 14, borderRadius: 8, marginBottom: 10 },
  itemText: { color: colors.text },
  actor: { color: colors.accent, fontWeight: '700' },
  storyTitle: { color: colors.text, fontWeight: '600', marginTop: 6 },
  commentText: { color: colors.muted, marginTop: 6, lineHeight: 20 },
  date: { color: colors.muted, fontSize: 12, marginTop: 8 },
});
