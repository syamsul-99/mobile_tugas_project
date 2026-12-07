import { Subject } from 'rxjs';

import { SAMPLE_REPORTS } from '@/data/sampleReports';
import type { ReportFilterCriteria } from '@/types/report';
import { createReportSearchPipeline, filterReports } from './reportSearchPipeline';

const baseCriteria: ReportFilterCriteria = {
  query: '',
  category: 'all',
  group: 'all',
  revision: 0,
};

const dagoMatches = filterReports(SAMPLE_REPORTS, { ...baseCriteria, query: 'dago' });
if (dagoMatches.length !== 2) {
  throw new Error(`Expected 2 Dago matches, got ${dagoMatches.length}`);
}

const fireMatches = filterReports(SAMPLE_REPORTS, { ...baseCriteria, category: 'fire' });
if (fireMatches.length !== 1 || fireMatches[0].id !== 'demo-03') {
  throw new Error(`Expected fire match demo-03, got ${JSON.stringify(fireMatches)}`);
}

const infraMatches = filterReports(SAMPLE_REPORTS, { ...baseCriteria, group: 'infrastruktur' });
if (infraMatches.length !== 3) {
  throw new Error(`Expected 3 infrastruktur matches, got ${infraMatches.length}`);
}

async function runPipelineChecks() {
  const criteria$ = new Subject<ReportFilterCriteria>();
  const emissions: { count: number; source: string }[] = [];

  const originalFetch = globalThis.fetch;
  let abortedCount = 0;

  globalThis.fetch = ((_url: unknown, init?: RequestInit) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        abortedCount += 1;
        reject(new Error('Aborted'));
      });
      setTimeout(() => reject(new Error('Network down')), 25);
    })) as typeof fetch;

  try {
    const sub = createReportSearchPipeline(criteria$, {
      getReports: () => SAMPLE_REPORTS,
      isOnline: () => true,
      apiUrl: 'https://example.invalid/reports',
      debounceMs: 20,
    }).subscribe((result) => {
      emissions.push({ count: result.reports.length, source: result.source });
    });

    // Ketikan cepat harus di-debounce sehingga hanya yang terakhir yang diproses.
    criteria$.next({ ...baseCriteria, query: 'b' });
    criteria$.next({ ...baseCriteria, query: 'ba' });
    criteria$.next({ ...baseCriteria, query: 'banjir' });
    await new Promise((r) => setTimeout(r, 80));

    // Query sama (dengan spasi) harus diabaikan oleh distinctUntilChanged.
    criteria$.next({ ...baseCriteria, query: ' banjir ' });
    await new Promise((r) => setTimeout(r, 40));

    if (emissions.length !== 1) {
      throw new Error(`Expected 1 debounced+distinct emission, got ${emissions.length}`);
    }
    if (emissions[0].source !== 'fallback' || emissions[0].count !== 1) {
      throw new Error(`Expected offline fallback with 1 banjir report, got ${JSON.stringify(emissions[0])}`);
    }

    // Uji switchMap membatalkan request sebelumnya saat query baru masuk.
    criteria$.next({ ...baseCriteria, query: 'jalan' });
    await new Promise((r) => setTimeout(r, 30));
    criteria$.next({ ...baseCriteria, query: 'dago' });
    await new Promise((r) => setTimeout(r, 80));

    if (abortedCount < 1) {
      throw new Error(`Expected switchMap to abort stale fetch, abortedCount=${abortedCount}`);
    }
    const last = emissions[emissions.length - 1];
    if (last.count !== 2 || last.source !== 'fallback') {
      throw new Error(`Expected final Dago fallback count=2, got ${JSON.stringify(last)}`);
    }

    sub.unsubscribe();
    criteria$.complete();
  } finally {
    globalThis.fetch = originalFetch;
  }

  console.log('reportSearchPipeline check ok');
}

void runPipelineChecks();
