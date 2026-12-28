import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../lib/naver-map-blocks.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;

const found = async () => ({ ok: true, json: async () => ({ addresses: [{ latitude: 37.5, longitude: 126.7 }] }) });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// 실제 네이버 스크립트처럼 onload 시점에 naver.maps만 있고 주소 검색 모듈(Service)은 없다.
function setup({ fetch = found, scriptFails = false } = {}) {
  const calls = { scripts: [], fetches: [], maps: [], destroyed: 0 };
  const maps = {
    LatLng: class { constructor(lat, lng) { Object.assign(this, { lat, lng }); } },
    Map: class { constructor(element, options) { calls.maps.push(options); } destroy() { calls.destroyed += 1; } },
    Marker: class {}
  };
  const window = {};
  const createElement = () => ({ setAttribute() {}, remove() { block.children = block.children.filter((child) => child !== this); } });
  const block = {
    dataset: { address: ' 경기도 부천시 오정구 삼작로 53 ' },
    children: [],
    querySelector: () => ({ textContent: '부천아트벙커' }),
    prepend(child) { this.children.unshift(child); }
  };
  const document = {
    createElement,
    head: { appendChild(script) {
      calls.scripts.push(script.src);
      setTimeout(() => {
        if (scriptFails) { script.onerror(); return; }
        window.naver = { maps };
        script.onload();
      }, 0);
    } }
  };
  const exports = {};
  vm.runInNewContext(compiled, {
    exports, window, document, AbortController, URLSearchParams,
    fetch: (url, options) => { calls.fetches.push({ url, options }); return fetch(url, options); }
  });
  const root = { querySelectorAll: () => [block] };
  return { calls, block, enhance: (clientId = 'id') => exports.enhanceMapBlocks(root, clientId) };
}

async function wait() { await settle(); await settle(); await settle(); }

test('주소 검색 모듈 없이 서버에서 받은 좌표로 지도를 그린다', async () => {
  const { calls, block, enhance } = setup();
  const cleanup = enhance();
  await wait();
  assert.equal(calls.scripts.length, 1);
  assert.equal(calls.scripts[0].includes('submodules'), false);
  const url = new URL(calls.fetches[0].url, 'https://example.test');
  assert.equal(url.pathname, '/api/maps/geocode');
  assert.equal(url.searchParams.get('query'), '경기도 부천시 오정구 삼작로 53');
  assert.equal(calls.maps.length, 1);
  assert.deepEqual({ ...calls.maps[0].center }, { lat: 37.5, lng: 126.7 });
  assert.equal(block.children.length, 1);

  cleanup();
  assert.equal(calls.destroyed, 1);
  assert.equal(block.children.length, 0);
});

test('좌표를 캐시하지 않고 글을 열 때마다 조회한다', async () => {
  const { calls, enhance } = setup();
  enhance()();
  await wait();
  enhance();
  await wait();
  assert.equal(calls.fetches.length, 2);
  assert.ok(calls.fetches.every(({ options }) => options.cache === 'no-store'));
  assert.equal(calls.maps.length, 1);
});

test('주소 조회나 스크립트 로드에 실패하면 블록을 그대로 둔다', async () => {
  const failures = [
    { fetch: async () => ({ ok: true, json: async () => ({ addresses: [] }) }) },
    { fetch: async () => ({ ok: false, status: 502 }) },
    { fetch: async () => { throw new Error('network'); } },
    { scriptFails: true }
  ];
  for (const options of failures) {
    const { calls, block, enhance } = setup(options);
    enhance();
    await wait();
    assert.equal(calls.maps.length, 0);
    assert.equal(block.children.length, 0);
  }
});

test('키가 없으면 아무것도 요청하지 않는다', async () => {
  const { calls, enhance } = setup();
  enhance('');
  await wait();
  assert.equal(calls.scripts.length + calls.fetches.length, 0);
});
