import { REPORT_CATEGORIES } from '@/constants/reportCategories';
import type { ReportCategory, ReportWithDistance } from '@/types/report';

export function filterReports(
  reports: ReportWithDistance[],
  query: string,
  category: ReportCategory | null,
): ReportWithDistance[] {
  const normalized = query.trim().toLowerCase();

  return reports.filter((report) => {
    if (category !== null && report.category !== category) return false;
    if (!normalized) return true;

    const categoryLabel = REPORT_CATEGORIES[report.category].label.toLowerCase();
    return (
      report.title.toLowerCase().includes(normalized) ||
      report.description.toLowerCase().includes(normalized) ||
      categoryLabel.includes(normalized)
    );
  });
}
