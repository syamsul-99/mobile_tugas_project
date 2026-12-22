import type { ReportWithDistance } from '@/types/report';
import { filterReports } from './reportFilter';

const fixtures: ReportWithDistance[] = [
  {
    id: 'r1',
    title: 'Genangan di Jl. Dago',
    category: 'flood',
    description: 'Air menutup dua lajur setelah hujan lebat.',
    latitude: -6.885,
    longitude: 107.613,
    reportedAt: '2026-12-22T01:00:00.000Z',
    isSample: true,
    distanceM: 500,
  },
  {
    id: 'r2',
    title: 'Lubang besar di Pasteur',
    category: 'road',
    description: 'Diameter sekitar satu meter, berbahaya malam hari.',
    latitude: -6.893,
    longitude: 107.588,
    reportedAt: '2026-12-22T01:10:00.000Z',
    isSample: true,
    distanceM: 1200,
  },
  {
    id: 'r3',
    title: 'Tebing retak Ciumbuleuit',
    category: 'landslide',
    description: 'Rawan material tanah turun ke bahu jalan.',
    latitude: -6.873,
    longitude: 107.604,
    reportedAt: '2026-12-22T01:20:00.000Z',
    isSample: true,
    distanceM: 2100,
  },
];

function expectIds(label: string, actual: ReportWithDistance[], expected: string[]) {
  const got = actual.map((r) => r.id).join(',');
  const want = expected.join(',');
  if (got !== want) {
    throw new Error(`${label}: got [${got}], expected [${want}]`);
  }
}

expectIds('empty query & null category', filterReports(fixtures, '   ', null), ['r1', 'r2', 'r3']);
expectIds('category filter only', filterReports(fixtures, '', 'road'), ['r2']);
expectIds('case-insensitive title match', filterReports(fixtures, ' DAGO ', null), ['r1']);
expectIds('description match', filterReports(fixtures, 'hujan lebat', null), ['r1']);
expectIds('category label match', filterReports(fixtures, 'longsor', null), ['r3']);
expectIds('combined filter match', filterReports(fixtures, 'jalan', 'landslide'), ['r3']);
expectIds('combined filter no match', filterReports(fixtures, 'dago', 'road'), []);
expectIds('no match', filterReports(fixtures, 'tsunami', null), []);

console.log('reportFilter check ok');
