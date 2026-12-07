import {
  Observable,
  catchError,
  debounceTime,
  distinctUntilChanged,
  of,
  switchMap,
  tap,
} from 'rxjs';

import { REPORT_CATEGORIES } from '@/constants/reportCategories';
import type { Report, ReportFilterCriteria } from '@/types/report';

export const DEFAULT_SEARCH_DEBOUNCE_MS = 300;

export interface SearchResult {
  reports: Report[];
  source: 'local' | 'remote' | 'fallback';
}

/** Filter lokal yang aman untuk offline fallback dan pencarian instan. */
export function filterReports(reports: Report[], criteria: ReportFilterCriteria): Report[] {
  const query = criteria.query.trim().toLowerCase();

  return reports.filter((report) => {
    const meta = REPORT_CATEGORIES[report.category];
    if (criteria.category !== 'all' && report.category !== criteria.category) return false;
    if (criteria.group !== 'all' && meta.group !== criteria.group) return false;
    if (!query) return true;

    const haystack = `${report.title} ${report.description} ${meta.label}`.toLowerCase();
    return haystack.includes(query);
  });
}

function sameCriteria(a: ReportFilterCriteria, b: ReportFilterCriteria): boolean {
  return (
    a.query === b.query &&
    a.category === b.category &&
    a.group === b.group &&
    a.revision === b.revision
  );
}

async function fetchRemoteReports(
  apiUrl: string,
  criteria: ReportFilterCriteria,
  signal: AbortSignal,
): Promise<Report[] | null> {
  const params = new URLSearchParams();
  if (criteria.query) params.set('q', criteria.query);
  if (criteria.category !== 'all') params.set('category', criteria.category);
  if (criteria.group !== 'all') params.set('group', criteria.group);

  const response = await fetch(`${apiUrl}?${params.toString()}`, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = (await response.json()) as unknown;
  return Array.isArray(data) ? (data as Report[]) : null;
}

export interface SearchPipelineOptions {
  getReports: () => Report[];
  isOnline: () => boolean;
  apiUrl?: string;
  debounceMs?: number;
  onFilteringChange?: (filtering: boolean) => void;
}

/**
 * Pipeline RxJS pencarian & penapisan laporan:
 * input -> trim -> debounceTime -> distinctUntilChanged -> switchMap(abortable) -> catchError fallback.
 */
export function createReportSearchPipeline(
  criteria$: Observable<ReportFilterCriteria>,
  {
    getReports,
    isOnline,
    apiUrl = process.env.EXPO_PUBLIC_REPORTS_API_URL,
    debounceMs = DEFAULT_SEARCH_DEBOUNCE_MS,
    onFilteringChange,
  }: SearchPipelineOptions,
): Observable<SearchResult> {
  return criteria$.pipe(
    debounceTime(debounceMs),
    distinctUntilChanged((prev, next) =>
      sameCriteria(
        { ...prev, query: prev.query.trim().toLowerCase() },
        { ...next, query: next.query.trim().toLowerCase() },
      ),
    ),
    tap(() => onFilteringChange?.(true)),
    switchMap((criteria) =>
      new Observable<SearchResult>((subscriber) => {
        const controller = new AbortController();
        const normalized: ReportFilterCriteria = {
          ...criteria,
          query: criteria.query.trim().toLowerCase(),
        };

        const run = async () => {
          const localMatches = filterReports(getReports(), normalized);
          if (!apiUrl || !isOnline()) {
            subscriber.next({ reports: localMatches, source: 'local' });
            subscriber.complete();
            return;
          }

          const remote = await fetchRemoteReports(apiUrl, normalized, controller.signal);
          if (controller.signal.aborted) return;

          if (!remote) {
            subscriber.next({ reports: localMatches, source: 'fallback' });
            subscriber.complete();
            return;
          }

          // Gabungkan laporan lokal yang belum tersinkron agar tidak hilang saat offline/online.
          const pendingLocal = localMatches.filter((r) => r.pendingSync);
          const merged = [...pendingLocal, ...remote];
          subscriber.next({ reports: merged, source: 'remote' });
          subscriber.complete();
        };

        run().catch((err) => {
          if (!controller.signal.aborted) subscriber.error(err);
        });

        return () => controller.abort();
      }).pipe(
        catchError(() =>
          of<SearchResult>({
            reports: filterReports(getReports(), criteria),
            source: 'fallback',
          }),
        ),
      ),
    ),
    tap(() => onFilteringChange?.(false)),
  );
}
