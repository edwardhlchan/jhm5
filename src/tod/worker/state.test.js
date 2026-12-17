import assert from 'node:assert/strict';
import test from 'node:test';
import worker from './index.js';

const url = 'https://example.org/api/tod/state';
const shared = {
  tasks: [{
    id: 1, title: 'Review', status: 'To-Do', priority: 'Medium', description: '',
    tags: ['Home'], deadline: null, createdAt: '2026-12-17T00:00:00Z',
  }],
  tags: ['Home'], priorities: ['Medium'], filterByTags: ['Home'],
};
const legacy = { ...shared, theme: 'dark', preferences: { theme: 'dark' } };

test('GET omits preferences from legacy records and empty stores', async () => {
  const response = await worker.fetch(new Request(url), { TOD_KV: { get: async () => legacy } });
  assert.deepEqual(await response.json(), shared);
  const empty = await worker.fetch(new Request(url), { TOD_KV: { get: async () => null } });
  assert.deepEqual(Object.keys(await empty.json()).sort(), Object.keys(shared).sort());
});

test('PUT saves shared fields only, even for older clients', async () => {
  let saved;
  const request = new Request(url, { method: 'PUT', body: JSON.stringify(legacy) });
  const response = await worker.fetch(request, {
    TOD_KV: { put: async (_key, value) => { saved = JSON.parse(value); } },
  });
  assert.equal(response.status, 204);
  assert.deepEqual(saved, shared);
});

test('task details and active or finished work survive PUT and GET', async () => {
  const task = { ...shared.tasks[0], user: 'Kai', remarks: 'Call back', tickets: 2, deadline: '2027-01-01T10:30' };
  const tasks = [
    { ...task, status: 'In Progress', work: [[100, 200], [300]] },
    { ...task, id: 2, status: 'Done', work: [[100, 200]], finishedAt: 200 },
  ];
  let data;
  const env = { TOD_KV: { put: async (_key, body) => { data = JSON.parse(body); }, get: async () => data } };
  await worker.fetch(new Request(url, { method: 'PUT', body: JSON.stringify({ tasks }) }), env);
  const response = await worker.fetch(new Request(url), env);
  assert.deepEqual((await response.json()).tasks, tasks);
});

test('ignore overlapping or out-of-order work without dropping adjacent intervals', async () => {
  const task = { ...shared.tasks[0], status: 'In Progress', work: [[100, 200], [150, 250], [10, 60], [200, 300], [300]] };
  const env = { TOD_KV: { get: async () => ({ tasks: [task] }) } };
  const response = await worker.fetch(new Request(url), env);
  assert.deepEqual((await response.json()).tasks[0].work, [[100, 200], [200, 300], [300]]);
});
