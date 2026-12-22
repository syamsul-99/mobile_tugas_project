import { useCallback, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AnimatedPressable from '@/components/ui/AnimatedPressable';
import { colors, space } from '@/constants/design';
import { REPORT_CATEGORIES } from '@/constants/reportCategories';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import type { NewReportInput } from '@/stores/reportStore';
import type { ReportCategory } from '@/types/report';

const CATEGORY_KEYS = Object.keys(REPORT_CATEGORIES) as ReportCategory[];

export interface ReportFormModalProps {
  visible: boolean;
  latitude: number;
  longitude: number;
  isSimulatedLocation: boolean;
  onClose: () => void;
  onSubmit: (input: NewReportInput) => void;
}

export default function ReportFormModal({
  visible,
  latitude,
  longitude,
  isSimulatedLocation,
  onClose,
  onSubmit,
}: ReportFormModalProps) {
  const insets = useSafeAreaInsets();
  const layout = useResponsiveLayout();

  const [category, setCategory] = useState<ReportCategory>('flood');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const resetForm = useCallback(() => {
    setCategory('flood');
    setTitle('');
    setDescription('');
    setError(null);
  }, []);

  useEffect(() => {
    if (!visible) resetForm();
  }, [resetForm, visible]);

  const handleClose = useCallback(() => {
    resetForm();
    onClose();
  }, [onClose, resetForm]);

  const handleSubmit = useCallback(() => {
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    if (!trimmedTitle) {
      setError('Judul laporan wajib diisi.');
      return;
    }
    if (!trimmedDescription) {
      setError('Deskripsi singkat wajib diisi.');
      return;
    }
    setError(null);
    onSubmit({
      title: trimmedTitle,
      category,
      description: trimmedDescription,
      latitude,
      longitude,
    });
    resetForm();
  }, [category, description, latitude, longitude, onSubmit, resetForm, title]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
        style={styles.avoiding}
      >
        <Pressable style={styles.backdrop} onPress={handleClose} accessibilityRole="button" accessibilityLabel="Tutup formulir laporan" />
        <View
          style={[
            styles.sheetWrap,
            {
              paddingBottom: Math.max(insets.bottom, space.md),
              paddingLeft: Math.max(insets.left, space.md),
              paddingRight: Math.max(insets.right, space.md),
            },
          ]}
          pointerEvents="box-none"
        >
          <View
            style={[
              styles.card,
              layout.isWide && styles.cardWide,
            ]}
          >
            <View style={styles.header}>
              <View style={styles.titleBlock}>
                <Text style={styles.heading}>Buat laporan warga</Text>
                <Text style={styles.subtitle}>
                  Tersimpan sementara di sesi lokal perangkat ini
                </Text>
              </View>
              <AnimatedPressable
                onPress={handleClose}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Tutup formulir"
              >
                <Text style={styles.closeText}>Tutup</Text>
              </AnimatedPressable>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.formContent}
            >
              <View style={styles.coordBadge}>
                <Text style={styles.coordLabel}>Koordinat laporan</Text>
                <Text style={styles.coordValue}>
                  {latitude.toFixed(5)}, {longitude.toFixed(5)}
                  {isSimulatedLocation ? ' (simulasi)' : ''}
                </Text>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Kategori</Text>
                <View style={styles.chips}>
                  {CATEGORY_KEYS.map((key) => {
                    const meta = REPORT_CATEGORIES[key];
                    const selected = category === key;
                    return (
                      <AnimatedPressable
                        key={key}
                        onPress={() => setCategory(key)}
                        style={[styles.chip, selected && styles.chipSelected]}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                      >
                        <View
                          style={[
                            styles.swatch,
                            {
                              backgroundColor: meta.color,
                              borderRadius: meta.group === 'bencana' ? 5 : 2,
                            },
                          ]}
                        />
                        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                          {meta.label}
                        </Text>
                      </AnimatedPressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Judul laporan</Text>
                <TextInput
                  style={styles.input}
                  value={title}
                  onChangeText={(text) => {
                    setTitle(text);
                    if (error) setError(null);
                  }}
                  placeholder="Contoh: Genangan di simpang Dago"
                  placeholderTextColor={colors.inkFaint}
                  maxLength={80}
                  returnKeyType="next"
                  accessibilityLabel="Judul laporan"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Deskripsi</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={description}
                  onChangeText={(text) => {
                    setDescription(text);
                    if (error) setError(null);
                  }}
                  placeholder="Jelaskan kondisi dan dampaknya bagi warga sekitar."
                  placeholderTextColor={colors.inkFaint}
                  multiline
                  textAlignVertical="top"
                  maxLength={280}
                  accessibilityLabel="Deskripsi laporan"
                />
              </View>

              {error && <Text style={styles.error}>{error}</Text>}

              <View style={styles.actions}>
                <AnimatedPressable
                  style={styles.secondaryButton}
                  onPress={handleClose}
                  accessibilityRole="button"
                >
                  <Text style={styles.secondaryButtonText}>Batal</Text>
                </AnimatedPressable>
                <AnimatedPressable
                  style={styles.primaryButton}
                  onPress={handleSubmit}
                  accessibilityRole="button"
                >
                  <Text style={styles.primaryButtonText}>Kirim laporan</Text>
                </AnimatedPressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  avoiding: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(11, 18, 32, 0.42)',
  },
  sheetWrap: {
    width: '100%',
    alignItems: 'center',
    maxHeight: '90%',
  },
  card: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    padding: space.lg,
    gap: space.md,
    maxHeight: '100%',
  },
  cardWide: {
    maxWidth: 560,
    marginBottom: space.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space.md,
  },
  titleBlock: { flex: 1, gap: 2 },
  heading: { fontSize: 16, fontWeight: '700', color: colors.ink },
  subtitle: { fontSize: 11, color: colors.inkFaint },
  closeText: { fontSize: 13, fontWeight: '600', color: colors.accent },
  formContent: { gap: space.md, paddingBottom: space.xs },
  coordBadge: {
    backgroundColor: colors.bg,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    gap: 2,
  },
  coordLabel: {
    fontSize: 10,
    color: colors.inkFaint,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  coordValue: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  field: { gap: space.xs },
  label: { fontSize: 12, fontWeight: '600', color: colors.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.bg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipSelected: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  swatch: { width: 8, height: 8 },
  chipText: { fontSize: 11, fontWeight: '500', color: colors.inkMuted },
  chipTextSelected: { color: colors.accent, fontWeight: '600' },
  input: {
    backgroundColor: colors.bg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: space.md,
    paddingVertical: space.sm + 2,
    fontSize: 14,
    color: colors.ink,
  },
  textArea: {
    minHeight: 88,
  },
  error: { fontSize: 12, color: colors.unhealthy },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: space.sm,
    marginTop: space.xs,
  },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm + 2,
  },
  primaryButtonText: { fontSize: 13, fontWeight: '600', color: colors.surface },
  secondaryButton: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    borderRadius: 8,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm + 2,
  },
  secondaryButtonText: { fontSize: 13, fontWeight: '600', color: colors.inkMuted },
});
