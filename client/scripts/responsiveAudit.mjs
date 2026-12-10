import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(__dirname, '..');
const reportDir = path.join(clientDir, '.responsive-report');

const PORT = 4179;
const BASE_URL = `http://localhost:${PORT}`;

const WIDTHS = [
  { name: '320', width: 320, height: 568 },
  { name: '360', width: 360, height: 800 },
  { name: '375', width: 375, height: 812 },
  { name: '414', width: 414, height: 896 },
  { name: '600', width: 600, height: 900 },
  { name: '768', width: 768, height: 1024 },
  { name: '1024', width: 1024, height: 768 },
  { name: '1280', width: 1280, height: 800 },
  { name: '1440', width: 1440, height: 900 },
  // Phone landscape viewports
  { name: '375-landscape', width: 667, height: 375 },
  { name: '360-landscape', width: 800, height: 360 },
];

const ROUTES = [
  { key: 'landing', path: '/', auth: false },
  { key: 'login', path: '/login', auth: false },
  { key: 'register', path: '/register', auth: false },
  { key: 'privacy', path: '/privacy', auth: false },
  { key: 'applications', path: '/applications', auth: true },
  { key: 'create-app', path: '/applications/new', auth: true },
  { key: 'app-detail-report', path: '/applications/app1', auth: true },
];

const MOCK_USER = {
  _id: 'user1',
  name: 'Aarav Sharma',
  email: 'demo@docucheck.example',
};

const MOCK_APP = {
  _id: 'app1',
  title: 'State Post-Matric Scholarship 2026',
  type: 'scholarship',
  status: 'checked',
  createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
};

const MOCK_DOCS = [
  {
    _id: 'doc1',
    docType: 'aadhaar',
    originalMime: 'image/png',
    sizeBytes: 142000,
    confidence: 0.94,
    userVerified: true,
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    extractedFields: {
      fullName: 'Aarav Kumar Sharma',
      dob: '05/03/2001',
      fatherName: 'Rajesh Sharma',
      motherName: 'Sunita Sharma',
      documentNumber: 'XXXX XXXX 1234',
      issueDate: null,
      address: '14 MG Road, Jaipur, Rajasthan',
      issuingAuthority: 'UIDAI',
    },
  },
  {
    _id: 'doc2',
    docType: 'marksheet10',
    originalMime: 'application/pdf',
    sizeBytes: 280000,
    confidence: 0.89,
    userVerified: false,
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    extractedFields: {
      fullName: 'Aarav K Sharma',
      dob: '03/05/2001',
      fatherName: 'Rajesh Kumar Sharma',
      motherName: null,
      documentNumber: 'RBSE-2017-8812',
      issueDate: '15/06/2017',
      address: null,
      issuingAuthority: 'RBSE Ajmer',
    },
  },
  {
    _id: 'doc3',
    docType: 'income',
    originalMime: 'image/jpeg',
    sizeBytes: 118000,
    confidence: 0.91,
    userVerified: true,
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    extractedFields: {
      fullName: 'Aarav Sharma',
      dob: null,
      fatherName: 'Rajesh Sharma',
      motherName: null,
      documentNumber: 'INC-2024-9102',
      issueDate: '10/01/2024',
      address: 'Jaipur',
      issuingAuthority: 'Tehsildar Jaipur',
    },
  },
  {
    _id: 'doc4',
    docType: 'photo',
    originalMime: 'image/jpeg',
    sizeBytes: 64200,
    confidence: null,
    userVerified: true,
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    extractedFields: {},
  },
];

const MOCK_REPORT = {
  _id: 'rep1',
  readinessScore: 55,
  generatedAt: new Date().toISOString(),
  summary: { critical: 1, warning: 2, ok: 1, skippedUnverified: 1 },
  issues: [
    {
      code: 'DOB_DAY_MONTH_SWAP',
      field: 'dob',
      severity: 'critical',
      docsInvolved: ['aadhaar', 'marksheet10'],
      details: '05/03/2001 on Aadhaar vs 03/05/2001 on 10th Marksheet (day/month swapped).',
    },
    {
      code: 'NAME_PARTIAL',
      field: 'fullName',
      severity: 'warning',
      docsInvolved: ['aadhaar', 'income'],
      details: 'Middle name missing on Income Certificate compared with Aadhaar.',
    },
    {
      code: 'DOC_EXPIRED',
      field: 'issueDate',
      severity: 'warning',
      docsInvolved: ['income'],
      details: 'Income certificate issue date exceeds the 12-month scholarship validity rule.',
    },
    {
      code: 'FATHER_NAME_MATCH',
      field: 'fatherName',
      severity: 'ok',
      docsInvolved: ['aadhaar', 'income'],
      details: "Father's name matches across verified Aadhaar and Income Certificate.",
    },
  ],
};

function findChrome() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Could not find Chrome or Edge binary');
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // keep polling
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server did not start within ${timeoutMs}ms`);
}

function attachApiMock(page) {
  return page.setRequestInterception(true).then(() => {
    page.on('request', (req) => {
      const url = req.url();
      if (!url.includes('/api/')) {
        return req.continue();
      }
      const headers = {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': 'authorization, content-type',
        'access-control-allow-methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
        'content-type': 'application/json',
      };
      if (req.method() === 'OPTIONS') {
        return req.respond({ status: 204, headers, body: '' });
      }
      if (url.endsWith('/api/auth/me')) {
        return req.respond({ status: 200, headers, body: JSON.stringify({ user: MOCK_USER }) });
      }
      if (url.endsWith('/api/applications')) {
        return req.respond({ status: 200, headers, body: JSON.stringify({ applications: [MOCK_APP] }) });
      }
      if (url.endsWith('/api/applications/app1')) {
        return req.respond({
          status: 200,
          headers,
          body: JSON.stringify({ application: MOCK_APP, documents: MOCK_DOCS, retentionHours: 24 }),
        });
      }
      if (url.endsWith('/api/applications/app1/reports/latest')) {
        return req.respond({
          status: 200,
          headers,
          body: JSON.stringify({ report: MOCK_REPORT, previousReadinessScore: 40 }),
        });
      }
      if (url.includes('/api/reports/') && url.endsWith('/explain')) {
        return req.respond({
          status: 200,
          headers,
          body: JSON.stringify({
            source: 'static',
            explanations: {
              DOB_DAY_MONTH_SWAP: {
                explanation: 'Day and month appear swapped between Aadhaar and 10th Marksheet.',
                whyItCausesRejection: 'Automated KYC and scholarship validation fails when DOB fields do not match canonical school records.',
                fixSteps: ['Check both original documents', 'Apply for demographic update on the non-canonical record'],
              },
            },
          }),
        });
      }
      return req.respond({ status: 200, headers, body: JSON.stringify({}) });
    });
  });
}

async function inspectViewport(page, isMobileWidth) {
  return page.evaluate((mobile) => {
    const vw = window.innerWidth;
    const docScrollW = document.documentElement.scrollWidth;
    const bodyScrollW = document.body ? document.body.scrollWidth : 0;
    const hasOverflow = docScrollW > vw + 1 || bodyScrollW > vw + 1;

    const getSelector = (el) => {
      const tag = el.tagName.toLowerCase();
      const id = el.id ? `#${el.id}` : '';
      const cls =
        typeof el.className === 'string' && el.className.trim()
          ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.')
          : '';
      const txt = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
      return `${tag}${id}${cls}${txt ? ` ("${txt}")` : ''}`;
    };

    const isClippedByAncestor = (el) => {
      let cur = el.parentElement;
      while (cur && cur !== document.documentElement) {
        const s = getComputedStyle(cur);
        if (
          s.overflowX === 'hidden' ||
          s.overflowX === 'clip' ||
          s.overflowX === 'auto' ||
          s.overflowX === 'scroll'
        ) {
          return true;
        }
        cur = cur.parentElement;
      }
      return false;
    };

    const overflowOffenders = [];
    const smallTargets = [];
    const smallTexts = [];
    const seenSmallTargetKeys = new Set();
    const seenSmallTextKeys = new Set();

    const all = document.querySelectorAll('body *');
    for (const el of all) {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;

      if (hasOverflow && (rect.right > vw + 1 || rect.left < -1) && !isClippedByAncestor(el)) {
        overflowOffenders.push({
          el: getSelector(el),
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          width: Math.round(rect.width),
        });
      }

      const isInteractive =
        el.matches('a, button, input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"]') &&
        !el.closest('[aria-hidden="true"]');
      if (isInteractive) {
        const afterStyle = getComputedStyle(el, '::after');
        const hasPseudoHit =
          el.classList.contains('touch-target-inline') &&
          afterStyle &&
          afterStyle.content !== 'none' &&
          parseFloat(afterStyle.minWidth) >= 43.5 &&
          parseFloat(afterStyle.minHeight) >= 43.5;
        const effectiveW = hasPseudoHit ? Math.max(rect.width, 44) : rect.width;
        const effectiveH = hasPseudoHit ? Math.max(rect.height, 44) : rect.height;

        if (effectiveW < 43.5 || effectiveH < 43.5) {
          const key = `${el.tagName}:${Math.round(effectiveW)}x${Math.round(effectiveH)}:${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 25)}`;
          if (!seenSmallTargetKeys.has(key)) {
            seenSmallTargetKeys.add(key);
            smallTargets.push({
              el: getSelector(el),
              w: Math.round(effectiveW * 10) / 10,
              h: Math.round(effectiveH * 10) / 10,
            });
          }
        }
      }

      if (mobile) {
        let hasDirectText = false;
        for (const node of el.childNodes) {
          if (node.nodeType === Node.TEXT_NODE && node.textContent.trim().length > 0) {
            hasDirectText = true;
            break;
          }
        }
        if (hasDirectText && !el.closest('[aria-hidden="true"]')) {
          const fsPx = parseFloat(style.fontSize);
          if (fsPx < 13.9) {
            const key = `${fsPx}:${(el.textContent || '').trim().slice(0, 30)}`;
            if (!seenSmallTextKeys.has(key)) {
              seenSmallTextKeys.add(key);
              smallTexts.push({
                el: getSelector(el),
                fontSize: Math.round(fsPx * 10) / 10,
              });
            }
          }
        }
      }
    }

    return {
      vw,
      docScrollW,
      bodyScrollW,
      hasOverflow,
      overflowOffenders: overflowOffenders.slice(0, 8),
      smallTargetCount: smallTargets.length,
      smallTargets: smallTargets.slice(0, 10),
      smallTextCount: smallTexts.length,
      smallTexts: smallTexts.slice(0, 8),
    };
  }, isMobileWidth);
}

async function main() {
  fs.mkdirSync(reportDir, { recursive: true });
  const executablePath = findChrome();

  // Start vite preview (assumes client/dist is built, or rebuild before calling)
  const preview = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['vite', 'preview', '--port', String(PORT), '--strictPort'],
    { cwd: clientDir, stdio: 'ignore', shell: process.platform === 'win32' }
  );

  let browser;
  try {
    await waitForServer(BASE_URL);
    browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const results = [];

    for (const theme of ['light', 'dark']) {
      for (const route of ROUTES) {
        const page = await browser.newPage();
        await attachApiMock(page);
        await page.evaluateOnNewDocument((t, needsAuth) => {
          localStorage.setItem('docucheck_theme', t);
          if (needsAuth) {
            localStorage.setItem('docucheck_token', 'mock-audit-jwt-token');
          } else {
            localStorage.removeItem('docucheck_token');
          }
        }, theme, route.auth);

        await page.goto(`${BASE_URL}${route.path}`, { waitUntil: 'networkidle2' });
        await new Promise((r) => setTimeout(r, 300));
        const finalPathname = await page.evaluate(() => window.location.pathname);

        for (const vp of WIDTHS) {
          await page.setViewport({ width: vp.width, height: vp.height, deviceScaleFactor: 1 });
          await new Promise((r) => setTimeout(r, 150));

          const isMobile = vp.width <= 600;
          const metrics = await inspectViewport(page, isMobile);

          // Capture representative screenshots for light and dark at phone, tablet, desktop
          if (['320', '375', '768', '1440', '375-landscape'].includes(vp.name)) {
            const shotPath = path.join(reportDir, `${route.key}-${vp.name}-${theme}.png`);
            await page.screenshot({ path: shotPath, fullPage: false });
          }

          if (metrics.hasOverflow || metrics.smallTargetCount > 0 || metrics.smallTextCount > 0) {
            results.push({
              route: route.path,
              renderedPath: finalPathname,
              theme,
              viewport: vp.name,
              ...metrics,
            });
          }
        }

        await page.close();
      }
    }

    // Also audit ExtractedFieldsModal open on app-detail at 320, 375, 768, 1280
    const modalPage = await browser.newPage();
    await attachApiMock(modalPage);
    await modalPage.evaluateOnNewDocument(() => {
      localStorage.setItem('docucheck_theme', 'light');
      localStorage.setItem('docucheck_token', 'mock-audit-jwt-token');
    });
    await modalPage.goto(`${BASE_URL}/applications/app1`, { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 250));
    const modalBtnClicked = await modalPage.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        /review|edit fields/i.test(b.textContent || '')
      );
      if (btn) {
        btn.click();
        return true;
      }
      return false;
    });
    if (!modalBtnClicked) {
      throw new Error('Could not find Review / Edit fields button to open ExtractedFieldsModal');
    }
    await new Promise((r) => setTimeout(r, 200));
    for (const vp of [WIDTHS[0], WIDTHS[2], WIDTHS[5], WIDTHS[7]]) {
      await modalPage.setViewport({ width: vp.width, height: vp.height });
      await new Promise((r) => setTimeout(r, 120));
      const m = await inspectViewport(modalPage, vp.width <= 600);
      await modalPage.screenshot({
        path: path.join(reportDir, `extracted-modal-${vp.name}-light.png`),
      });
      if (m.hasOverflow || m.smallTargetCount > 0 || m.smallTextCount > 0) {
        results.push({ route: '/applications/app1 (modal)', theme: 'light', viewport: vp.name, ...m });
      }
    }
    await modalPage.close();

    const reportPath = path.join(reportDir, 'audit-summary.json');
    fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));

    console.log(`Audit complete. Findings entries: ${results.length}`);
    console.log(`Saved full JSON to ${reportPath}`);
    // Print compact summary grouped per route + issue type so output is crystal-clear
    console.log('\n=== HORIZONTAL OVERFLOW SUMMARY ===');
    for (const entry of results) {
      if (entry.hasOverflow) {
        console.log(
          `${entry.route} (rendered ${entry.renderedPath || entry.route}) @ ${entry.viewport} (${entry.theme}): scrollW=${entry.docScrollW} > vw=${entry.vw} | offenders=${entry.overflowOffenders.map((o) => `${o.el}[${o.left}..${o.right}]`).slice(0, 4).join(', ')}`
        );
      }
    }

    console.log('\n=== UNIQUE SMALL CLICK TARGETS (<44px, per route in light theme) ===');
    const seenByRoute = new Map();
    for (const entry of results) {
      if (entry.theme !== 'light' || entry.smallTargetCount === 0) continue;
      if (!seenByRoute.has(entry.route)) seenByRoute.set(entry.route, new Map());
      const m = seenByRoute.get(entry.route);
      for (const t of entry.smallTargets) {
        if (!m.has(t.el)) m.set(t.el, `${t.w}x${t.h} (@ ${entry.viewport})`);
      }
    }
    for (const [r, map] of seenByRoute) {
      console.log(`\nRoute: ${r}`);
      for (const [el, size] of map) {
        console.log(`  - ${el} -> ${size}`);
      }
    }

    console.log('\n=== UNIQUE SMALL MOBILE TEXT (<14px @ <=600px, per route in light theme) ===');
    const seenTextByRoute = new Map();
    for (const entry of results) {
      if (entry.theme !== 'light' || entry.smallTextCount === 0) continue;
      if (!seenTextByRoute.has(entry.route)) seenTextByRoute.set(entry.route, new Map());
      const m = seenTextByRoute.get(entry.route);
      for (const t of entry.smallTexts) {
        if (!m.has(t.el)) m.set(t.el, `${t.fontSize}px (@ ${entry.viewport})`);
      }
    }
    for (const [r, map] of seenTextByRoute) {
      console.log(`\nRoute: ${r}`);
      for (const [el, fs] of map) {
        console.log(`  - ${el} -> ${fs}`);
      }
    }
  } finally {
    if (browser) await browser.close();
    preview.kill();
    if (process.platform === 'win32' && preview.pid) {
      spawn('taskkill', ['/PID', String(preview.pid), '/T', '/F'], { stdio: 'ignore' });
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
