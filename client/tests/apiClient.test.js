import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import api from '../src/api/axios.js';
import {
  extractDocumentDetails,
  runApplicationCheck,
  uploadDocumentFile,
} from '../src/api/applications.js';

test('extractDocumentDetails does not send literal "null" or JSON content-type, and uploadDocumentFile lets FormData set boundary', async (t) => {
  const capturedRequests = [];

  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      capturedRequests.push({
        method: req.method,
        url: req.url,
        contentType: req.headers['content-type'] || null,
        body: Buffer.concat(chunks).toString('utf8'),
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          applicable: true,
          document: { id: 'doc123', docType: 'aadhaar' },
        })
      );
    });
  });

  await new Promise((resolve) => server.listen(0, resolve));
  const originalBaseUrl = api.defaults.baseURL;
  api.defaults.baseURL = `http://127.0.0.1:${server.address().port}`;

  t.after(async () => {
    api.defaults.baseURL = originalBaseUrl;
    await new Promise((resolve) => server.close(resolve));
  });

  // 1. extractDocumentDetails must NOT send literal "null" or application/json
  await extractDocumentDetails('doc123');
  assert.equal(capturedRequests.length, 1);
  assert.equal(capturedRequests[0].method, 'POST');
  assert.equal(capturedRequests[0].url, '/documents/doc123/extract');
  assert.notEqual(capturedRequests[0].body, 'null');
  assert.equal(capturedRequests[0].body, '');
  assert.notEqual(capturedRequests[0].contentType, 'application/json');

  // 2. uploadDocumentFile must strip default JSON Content-Type so FormData sets boundary
  const dummyBlob = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], {
    type: 'image/png',
  });
  await uploadDocumentFile('app123', 'photo', dummyBlob);
  assert.equal(capturedRequests.length, 2);
  assert.equal(capturedRequests[1].method, 'POST');
  assert.equal(capturedRequests[1].url, '/applications/app123/documents');
  assert.match(capturedRequests[1].contentType || '', /^multipart\/form-data; boundary=/);

  // 3. runApplicationCheck must NOT send literal "null" or JSON content-type
  await runApplicationCheck('app123');
  assert.equal(capturedRequests.length, 3);
  assert.equal(capturedRequests[2].method, 'POST');
  assert.equal(capturedRequests[2].url, '/applications/app123/check');
  assert.notEqual(capturedRequests[2].body, 'null');
  assert.equal(capturedRequests[2].body, '');
  assert.notEqual(capturedRequests[2].contentType, 'application/json');
});
