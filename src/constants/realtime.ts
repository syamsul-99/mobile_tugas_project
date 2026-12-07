import { colors } from '@/constants/design';
import type { RealtimeStatus } from '@/types/report';

export const REALTIME_STATUS_META: Record<RealtimeStatus, { label: string; color: string }> = {
  idle: { label: 'Menyiapkan stream', color: colors.inkFaint },
  connecting: { label: 'Menghubungkan WS…', color: colors.moderate },
  live: { label: 'Live WS', color: colors.good },
  demo: { label: 'Stream Demo', color: colors.accent },
  reconnecting: { label: 'Menyambung ulang…', color: colors.moderate },
  background: { label: 'Dijeda (Background)', color: colors.inkFaint },
  offline: { label: 'Offline (Cache)', color: colors.unhealthy },
};
