import test from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedImageUrl, normalizeExternalImageUrl } from './imageProxy.ts';

test('normalizeExternalImageUrl normalizes relative and protocol-relative URLs and rejects favicons', () => {
  assert.equal(
    normalizeExternalImageUrl('//www.metacritic.com/a/img/test.jpg'),
    'https://www.metacritic.com/a/img/test.jpg'
  );
  assert.equal(
    normalizeExternalImageUrl('/a/img/catalog/provider/7/2/sample.jpg'),
    'https://www.metacritic.com/a/img/catalog/provider/7/2/sample.jpg'
  );
  assert.equal(normalizeExternalImageUrl('https://www.metacritic.com/a/img/favicon.svg'), '');
  assert.equal(normalizeExternalImageUrl(''), '');
});

test('isAllowedImageUrl accepts trusted game/video image hosts and rejects SSRF hosts', () => {
  assert.equal(
    isAllowedImageUrl('https://www.metacritic.com/a/img/resize/abc/catalog/provider/6/12/test.jpg'),
    true
  );
  assert.equal(isAllowedImageUrl('https://i.ytimg.com/vi/294FLekjXYw/hqdefault.jpg'), true);
  assert.equal(
    isAllowedImageUrl('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4145180/header.jpg'),
    true
  );
  assert.equal(isAllowedImageUrl('http://localhost:3000/secret.png'), false);
  assert.equal(isAllowedImageUrl('http://127.0.0.1/internal.png'), false);
  assert.equal(isAllowedImageUrl('http://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isAllowedImageUrl('https://evil.example.com/tracker.jpg'), false);
});
