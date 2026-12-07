import { useEffect, useRef } from 'react';
import { BehaviorSubject } from 'rxjs';

import { createReportSearchPipeline } from '@/services/reportSearchPipeline';
import { selectEffectiveOnline, useReportStore } from '@/stores/reportStore';
import type { ReportFilterCriteria } from '@/types/report';

/**
 * Menghubungkan state filter Zustand ke pipeline RxJS
 * (debounceTime -> distinctUntilChanged -> switchMap).
 */
export function useReportSearch(): void {
  const searchQuery = useReportStore((s) => s.searchQuery);
  const selectedCategory = useReportStore((s) => s.selectedCategory);
  const selectedGroup = useReportStore((s) => s.selectedGroup);
  const revision = useReportStore((s) => s.revision);
  const setFiltering = useReportStore((s) => s.setFiltering);
  const commitFilteredReports = useReportStore((s) => s.commitFilteredReports);

  const subjectRef = useRef<BehaviorSubject<ReportFilterCriteria> | null>(null);

  useEffect(() => {
    const initial: ReportFilterCriteria = {
      query: useReportStore.getState().searchQuery,
      category: useReportStore.getState().selectedCategory,
      group: useReportStore.getState().selectedGroup,
      revision: useReportStore.getState().revision,
    };
    const subject = new BehaviorSubject<ReportFilterCriteria>(initial);
    subjectRef.current = subject;

    const subscription = createReportSearchPipeline(subject, {
      getReports: () => useReportStore.getState().reports,
      isOnline: () => selectEffectiveOnline(useReportStore.getState()),
      onFilteringChange: setFiltering,
    }).subscribe(({ reports, source }) => {
      commitFilteredReports(reports, source);
    });

    return () => {
      subscription.unsubscribe();
      subject.complete();
      subjectRef.current = null;
    };
  }, [commitFilteredReports, setFiltering]);

  useEffect(() => {
    subjectRef.current?.next({
      query: searchQuery,
      category: selectedCategory,
      group: selectedGroup,
      revision,
    });
  }, [searchQuery, selectedCategory, selectedGroup, revision]);
}
