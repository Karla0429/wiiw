import React from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAppStyles, useAppTheme } from '../context/AppThemeContext';

export default function ConfirmDeleteStoryModal({ visible, storyTitle, deleting, onCancel, onConfirm }) {
  const { colors } = useAppTheme();
  const styles = useAppStyles(createStyles);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!deleting) onCancel();
      }}
    >
      <View style={styles.overlay}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <Text style={styles.title}>Confirmar eliminación</Text>
          <Text style={styles.message}>
            ¿Eliminar “{storyTitle || 'Sin título'}”? La historia y todos sus capítulos se borrarán de la base de datos. Esta acción no se puede deshacer.
          </Text>
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={onCancel}
              disabled={deleting}
              accessibilityRole="button"
            >
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.deleteButton]}
              onPress={onConfirm}
              disabled={deleting}
              accessibilityRole="button"
            >
              {deleting
                ? <ActivityIndicator color={colors.white} />
                : <Text style={styles.deleteText}>Sí, eliminar</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.scrim, justifyContent: 'center', alignItems: 'center', padding: 20 },
  dialog: { width: '100%', maxWidth: 460, backgroundColor: colors.background, borderRadius: 12, padding: 20 },
  title: { color: colors.text, fontSize: 20, fontWeight: 'bold', marginBottom: 12 },
  message: { color: colors.text, lineHeight: 22 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 22 },
  button: { minWidth: 110, minHeight: 42, borderRadius: 8, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  cancelButton: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  cancelText: { color: colors.text, fontWeight: '600' },
  deleteButton: { backgroundColor: '#B42318' },
  deleteText: { color: colors.white, fontWeight: '600' },
});
