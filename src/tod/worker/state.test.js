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
