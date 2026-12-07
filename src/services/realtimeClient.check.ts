import { createDemoRealtimeStream, parseRealtimePayload, sendRealtimeReport } from './realtimeClient';

const validPayload = JSON.stringify({
  type: 'report:new',
  payload: {
    id: 'ws-1',
    title: 'Banjir Pasteur',
    category: 'flood',
    description: 'Air setinggi 40 cm',
    latitude: -6.89,
    longitude: 107.59,
    reportedAt: '2026-12-08T06:00:00.000Z',
    isSample: false,
  },
});

const parsed = parseRealtimePayload(validPayload);
if (!parsed || parsed.kind !== 'report' || parsed.report.id !== 'ws-1') {
  throw new Error(`Valid payload failed to parse: ${JSON.stringify(parsed)}`);
}

if (parseRealtimePayload('{invalid json') !== null) {
  throw new Error('Malformed JSON must return null');
}

if (parseRealtimePayload(JSON.stringify({ type: 'pong' })) !== null) {
  throw new Error('Heartbeat pong must return null');
}

if (
  parseRealtimePayload(
    JSON.stringify({
      id: 'bad-cat',
      title: 'Test',
      category: 'unknown-category',
      description: 'x',
      latitude: 0,
      longitude: 0,
      reportedAt: '2026-12-08T06:00:00.000Z',
    }),
  ) !== null
) {
  throw new Error('Unknown category must be rejected');
}

const sampleReport = {
  id: 'u-1',
  title: 'Jalan berlubang',
  category: 'road' as const,
  description: 'Dalam 30 cm',
  latitude: -6.9,
  longitude: 107.6,
  reportedAt: '2026-12-08T06:00:00.000Z',
  isSample: false,
};

if (sendRealtimeReport(sampleReport, false, undefined) !== false) {
  throw new Error('Offline sendRealtimeReport must return false so report queues to outbox');
}

let receivedId: string | null = null;
const sub = createDemoRealtimeStream().subscribe((ev) => {
  if (ev.kind === 'report') receivedId = ev.report.id;
});

const sent = sendRealtimeReport(sampleReport, true, undefined);
sub.unsubscribe();

if (!sent || receivedId !== 'u-1') {
  throw new Error(`Expected online demo send to emit u-1, sent=${String(sent)}, got=${String(receivedId)}`);
}

console.log('realtimeClient check ok');
