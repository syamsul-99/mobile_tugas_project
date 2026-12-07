import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { colors, space } from '@/constants/design';
import { REPORT_CATEGORIES } from '@/constants/reportCategories';
import type { ReportCategory, ReportDraft } from '@/types/report';

const CATEGORIES = Object.keys(REPORT_CATEGORIES) as ReportCategory[];

interface Props {
  visible: boolean;
  latitude: number;
  longitude: number;
  isOnline: boolean;
  onClose: () => void;
  onSubmit: (draft: ReportDraft) => void;
}

export default function ReportComposerModal({
  visible,
  latitude,
  longitude,
  isOnline,
  onClose,
  onSubmit,
}: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ReportCategory>('flood');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    if (title.trim().length < 4) {
      setError('Judul laporan minimal 4 karakter.');
      return;
    }
    onSubmit({
      title: title.trim(),
      category,
      description: description.trim() || 'Laporan dikirim melalui aplikasi UdaraWaspada.',
      latitude,
      longitude,
    });
    setTitle('');
    setDescription('');
    setError(null);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Kirim laporan warga</Text>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button">
              <Text style={styles.cancel}>Batal</Text>
            </Pressable>
          </View>

          <Text style={styles.caption}>
            Koordinat: {latitude.toFixed(5)}, {longitude.toFixed(5)} ·{' '}
            {isOnline ? 'Dikirim langsung' : 'Offline: masuk antrean sync'}
          </Text>

          <Text style={styles.label}>Kategori</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {CATEGORIES.map((item) => {
              const meta = REPORT_CATEGORIES[item];
              const active = category === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setCategory(item)}
                  style={[styles.chip, active && styles.chipActive]}
                  accessibilityRole="button"
                >
                  <View style={[styles.swatch, { backgroundColor: meta.color }]} />
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {meta.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text style={styles.label}>Judul singkat</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              if (error) setError(null);
            }}
            placeholder="Mis. Genangan air di Jl. Dipatiukur"
            placeholderTextColor={colors.inkFaint}
          />

          <Text style={styles.label}>Keterangan</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={description}
            onChangeText={setDescription}
            placeholder="Jelaskan kondisi sekitar…"
            placeholderTextColor={colors.inkFaint}
            multiline
            numberOfLines={3}
          />

          {error && <Text style={styles.error}>{error}</Text>}

          <Pressable style={styles.submitButton} onPress={handleSubmit} accessibilityRole="button">
            <Text style={styles.submitText}>
              {isOnline ? 'Kirim laporan' : 'Simpan ke antrean offline'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(11, 18, 32, 0.45)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: space.xl,
    gap: space.sm,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: colors.ink },
  cancel: { fontSize: 13, fontWeight: '600', color: colors.inkMuted },
  caption: { fontSize: 11, color: colors.inkFaint, fontVariant: ['tabular-nums'] },
  label: { fontSize: 12, fontWeight: '600', color: colors.inkMuted, marginTop: space.xs },
  chips: { gap: space.sm, paddingVertical: space.xs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipActive: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  swatch: { width: 8, height: 8, borderRadius: 4 },
  chipText: { fontSize: 12, color: colors.inkMuted },
  chipTextActive: { color: colors.accent, fontWeight: '600' },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    borderRadius: 8,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    fontSize: 13,
    color: colors.ink,
    backgroundColor: colors.bg,
  },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  error: { fontSize: 12, color: colors.unhealthy },
  submitButton: {
    marginTop: space.sm,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: space.md,
    alignItems: 'center',
  },
  submitText: { fontSize: 13, fontWeight: '600', color: colors.surface },
});
