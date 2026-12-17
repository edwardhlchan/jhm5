import assert from 'node:assert/strict';
import test from 'node:test';
import { changeStage, report, timeRange } from './tickets.js';

const midnight = new Date(2027, 0, 1).getTime();
const minute = 60000;
const task = { status: 'To-Do', createdAt: new Date(midnight - minute).toISOString(), tickets: 2 };

test('pause and resume charge only active minutes; exact budget counts as within', () => {
  const started = changeStage(task, 'In Progress', midnight);
  const paused = changeStage(started, 'To-Do', midnight + 4 * minute);
  const resumed = changeStage(paused, 'In Progress', midnight + 10 * minute);
  const done = changeStage(resumed, 'Done', midnight + 26 * minute);
  const today = timeRange('Today', midnight + 30 * minute);
  const result = report([done], today, midnight + 30 * minute);
  assert.equal(result.assigned.length, 0);
  assert.equal(result.finished, 1);
  assert.equal(result.within, 1);
  assert.equal(result.used, 2);
  const reopened = changeStage(done, 'In Progress', midnight + 27 * minute);
  assert.equal(report([reopened], today, midnight + 28 * minute).finished, 0);
  const late = changeStage(reopened, 'Done', midnight + 28 * minute);
  const updated = report([late], today, midnight + 30 * minute);
  assert.equal(updated.outside, 1);
  assert.equal(updated.used, 3);
});

test('tickets count when started, without charging a partial block twice at midnight', () => {
  const active = changeStage(task, 'In Progress', midnight - minute);
  const now = midnight + 11 * minute;
  const yesterday = report([active], timeRange('Yesterday', now), now);
  assert.equal(yesterday.assigned.length, 1);
  assert.equal(yesterday.used, 1);
  assert.equal(report([active], timeRange('Today', now), now).used, 1);
  assert.equal(report([active], timeRange('Last 24 Hours', now), now).used, 2);
});

test('older finishes count all-time without invented dates or durations', () => {
  const legacy = { status: 'Done', createdAt: task.createdAt };
  const result = report([legacy], timeRange('All time', midnight), midnight);
  assert.equal(result.finished, 1);
  assert.equal(result.within + result.outside + result.used, 0);
  assert.equal(report([legacy], timeRange('Last Month', midnight), midnight).finished, 0);
});

test('ranges include the last local day and cross year boundaries', () => {
  const last = timeRange('Last Month', midnight);
  assert.equal(last.start, new Date(2026, 11, 1).getTime());
  assert.equal(last.end, midnight);
  assert.deepEqual(timeRange('Custom', midnight, '2026-12-01', '2026-12-31'), last);
  assert.equal(timeRange('Last 7 Days', midnight).start, new Date(2026, 11, 26).getTime());
});
