import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(__dirname, '..');
const reportDir = path.join(clientDir, '.responsive-report');

const PORT = 4181;
const BASE_URL = `http://localhost:${PORT}`;
const WIDTHS = [
  { width: 320, height: 700 },
  { width: 375, height: 812 },
  { width: 414, height: 896 },
  { width: 600, height: 900 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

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
  throw new Error('Chrome/Edge not found');
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // keep waiting
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Preview server timed out');
}

async function checkClippedInsideSection(page, sectionSelector, ignoreMarqueeTrack = false) {
  return page.evaluate(
    (sel, skipMarquee) => {
      const section = document.querySelector(sel);
      if (!section) return { found: false, clips: [] };

      const clips = [];
      const vw = window.innerWidth;
      const elements = [section, ...section.querySelectorAll('*')];

      const isVisible = (el) => {
        const s = getComputedStyle(el);
        if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };

      const labelOf = (el) => {
        const tag = el.tagName.toLowerCase();
        const id = el.id ? `#${el.id}` : '';
        const txt = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 45);
        return `${tag}${id} ("${txt}")`;
      };

      for (const el of elements) {
        if (!isVisible(el)) continue;
        if (el.closest('[aria-hidden="true"]')) continue;
        if (skipMarquee && el.classList.contains('marquee-track')) continue;

        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();

        // 1. Self horizontal clipping: overflow hidden/clip and scrollWidth > clientWidth
        if (
          (style.overflowX === 'hidden' || style.overflowX === 'clip') &&
          el.clientWidth > 0 &&
          el.scrollWidth > el.clientWidth + 1
        ) {
          clips.push({
            kind: 'self-scrollWidth',
            el: labelOf(el),
            scrollWidth: el.scrollWidth,
            clientWidth: el.clientWidth,
          });
        }

        // 2. Direct text node element extending beyond any clipping ancestor inside section
        let hasDirectText = false;
        for (const n of el.childNodes) {
          if (n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0) {
            hasDirectText = true;
            break;
          }
        }
        if (!hasDirectText) continue;

        if (rect.right > vw + 1 || rect.left < -1) {
          clips.push({
            kind: 'viewport-clip',
            el: labelOf(el),
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            vw,
          });
        }

        let cur = el.parentElement;
        while (cur && cur !== document.body) {
          if (skipMarquee && cur.classList.contains('marquee-track')) break;
          const cs = getComputedStyle(cur);
          if (cs.overflowX === 'hidden' || cs.overflowX === 'clip') {
            const cRect = cur.getBoundingClientRect();
            if (rect.right > cRect.right + 1 || rect.left < cRect.left - 1) {
              clips.push({
                kind: 'ancestor-clip',
                el: labelOf(el),
                elBox: `${Math.round(rect.left)}..${Math.round(rect.right)}`,
                ancestor: labelOf(cur),
                ancestorBox: `${Math.round(cRect.left)}..${Math.round(cRect.right)}`,
              });
            }
            break;
          }
          cur = cur.parentElement;
        }
      }

      return { found: true, clips: clips.slice(0, 15) };
    },
    sectionSelector,
    ignoreMarqueeTrack
  );
}

async function setLanguage(page, lang) {
  const vw = page.viewport().width;
  await page.evaluate(async (targetLang, width) => {
    const wantsHindi = targetLang === 'hi';
    const currentIsHindi = document.documentElement.innerHTML.includes('सरकारी आवेदन से पहले');
    if (wantsHindi === currentIsHindi) return;

    if (width < 640) {
      const ham = document.querySelector('button[aria-label="Toggle navigation menu"]');
      if (ham) ham.click();
      await new Promise((r) => setTimeout(r, 80));
      const langBtns = Array.from(document.querySelectorAll('button[aria-label="Toggle landing page language"]'));
      const visBtn = langBtns.find((b) => b.getBoundingClientRect().width > 0);
      if (visBtn) visBtn.click();
    } else {
      const langBtns = Array.from(document.querySelectorAll('button[aria-label="Toggle landing page language"]'));
      const visBtn = langBtns.find((b) => b.getBoundingClientRect().width > 0);
      if (visBtn) visBtn.click();
    }
  }, lang, vw);
  await new Promise((r) => setTimeout(r, 120));
}

async function main() {
  fs.mkdirSync(reportDir, { recursive: true });
  const preview = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['vite', 'preview', '--port', String(PORT), '--strictPort'],
    { cwd: clientDir, stdio: 'ignore', shell: process.platform === 'win32' }
  );

  let browser;
  try {
    await waitForServer(BASE_URL);
    browser = await puppeteer.launch({
      executablePath: findChrome(),
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const beforeAfterFailures = [];
    const otherSectionClips = [];

    for (const theme of ['light', 'dark']) {
      for (const lang of ['en', 'hi']) {
        const page = await browser.newPage();
        await page.evaluateOnNewDocument((t) => {
          localStorage.setItem('docucheck_theme', t);
          localStorage.removeItem('docucheck_token');
        }, theme);
        await page.goto(BASE_URL, { waitUntil: 'networkidle2' });

        for (const vp of WIDTHS) {
          await page.setViewport({ width: vp.width, height: vp.height, deviceScaleFactor: 1 });
          await setLanguage(page, lang);

          // Scroll #before-after into view so IntersectionObserver reveals it
          await page.evaluate(() => {
            document.querySelector('#before-after')?.scrollIntoView({ block: 'center' });
          });
          await new Promise((r) => setTimeout(r, 200));

          const states =
            vp.width < 768
              ? [
                  { name: 'before', btnId: '#before-after-tab-before' },
                  { name: 'after', btnId: '#before-after-tab-after' },
                ]
              : [
                  { name: 'before', btnText: lang === 'en' ? 'Show Rejected' : 'अस्वीकृत दिखाएँ' },
                  { name: 'after', btnText: lang === 'en' ? 'Show Caught Early' : 'समय पर जांचा दिखाएँ' },
                ];

          for (const st of states) {
            await page.evaluate((s) => {
              if (s.btnId) {
                document.querySelector(s.btnId)?.click();
              } else if (s.btnText) {
                const btns = Array.from(document.querySelectorAll('#before-after button'));
                btns.find((b) => (b.textContent || '').includes(s.btnText))?.click();
              }
            }, st);
            await new Promise((r) => setTimeout(r, 150));

            const check = await checkClippedInsideSection(page, '#before-after', false);
            if (!check.found || check.clips.length > 0) {
              beforeAfterFailures.push({ theme, lang, width: vp.width, state: st.name, check });
            }

            // Capture screenshot of BeforeAfterSection element
            const handle = await page.$('#before-after');
            if (handle) {
              await handle.screenshot({
                path: path.join(
                  reportDir,
                  `before-after-${lang}-${theme}-${vp.width}-${st.name}.png`
                ),
              });
            }
          }

          // Quick clipped-content scan of the other landing sections in light mode
          if (theme === 'light') {
            // 1. Product preview tabs (check each of the 4 tabs)
            await page.evaluate(() => {
              const h = Array.from(document.querySelectorAll('h2')).find((x) =>
                x.textContent?.includes('Walk through') || x.textContent?.includes('सत्यापन वर्कस्पेस')
              );
              h?.closest('section')?.setAttribute('data-audit-preview', 'true');
              h?.closest('section')?.scrollIntoView({ block: 'center' });
            });
            for (const tabId of ['#preview-tab-upload', '#preview-tab-review', '#preview-tab-report', '#preview-tab-affidavit']) {
              await page.evaluate((id) => document.querySelector(id)?.click(), tabId);
              await new Promise((r) => setTimeout(r, 80));
              const res = await checkClippedInsideSection(page, 'section[data-audit-preview="true"]', false);
              if (res.clips.length > 0) {
                otherSectionClips.push({ section: `ProductPreview (${tabId})`, lang, width: vp.width, clips: res.clips });
              }
            }

            // 2. Bento grid (#features)
            await page.evaluate(() => document.querySelector('#features')?.scrollIntoView({ block: 'center' }));
            await new Promise((r) => setTimeout(r, 80));
            const featRes = await checkClippedInsideSection(page, '#features', false);
            if (featRes.clips.length > 0) {
              otherSectionClips.push({ section: 'BentoGrid (#features)', lang, width: vp.width, clips: featRes.clips });
            }

            // 3. Pipeline (#under-the-hood)
            await page.evaluate(() => document.querySelector('#under-the-hood')?.scrollIntoView({ block: 'center' }));
            await new Promise((r) => setTimeout(r, 80));
            const pipeRes = await checkClippedInsideSection(page, '#under-the-hood', false);
            if (pipeRes.clips.length > 0) {
              otherSectionClips.push({ section: 'Pipeline (#under-the-hood)', lang, width: vp.width, clips: pipeRes.clips });
            }

            // 4. Supported Docs Marquee
            await page.evaluate(() => {
              const s = document.querySelector('#supported-docs-heading')?.closest('section');
              s?.setAttribute('data-audit-marquee', 'true');
              s?.scrollIntoView({ block: 'center' });
            });
            await new Promise((r) => setTimeout(r, 80));
            const marqRes = await checkClippedInsideSection(page, 'section[data-audit-marquee="true"]', false);
            if (marqRes.clips.length > 0) {
              otherSectionClips.push({ section: 'SupportedDocsMarquee', lang, width: vp.width, clips: marqRes.clips });
            }
          }
        }

        await page.close();
      }
    }

    // Verify prefers-reduced-motion stops marquee animation & wraps all 11 chips cleanly at 320px
    const rmPage = await browser.newPage();
    await rmPage.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await rmPage.setViewport({ width: 320, height: 800, deviceScaleFactor: 1 });
    await rmPage.goto(BASE_URL, { waitUntil: 'networkidle2' });
    await rmPage.evaluate(() => {
      document.querySelector('#supported-docs-heading')?.closest('section')?.setAttribute('data-audit-marquee-rm', 'true');
    });
    const rmMarquee = await checkClippedInsideSection(rmPage, 'section[data-audit-marquee-rm="true"]', false);
    console.log(`\nReduced-motion marquee clipped count @ 320px: ${rmMarquee.clips.length}`);
    await rmPage.close();

    console.log(`\nBeforeAfterSection clipped failures count: ${beforeAfterFailures.length}`);
    if (beforeAfterFailures.length > 0) {
      console.log(JSON.stringify(beforeAfterFailures, null, 2));
    }

    console.log(`\nOther Landing Sections clipped-content scan entries: ${otherSectionClips.length}`);
    const seen = new Set();
    for (const item of otherSectionClips) {
      for (const c of item.clips) {
        const key = `${item.section}|${item.lang}|${c.kind}|${c.el}`;
        if (!seen.has(key)) {
          seen.add(key);
          console.log(`- [${item.section}] (${item.lang} @ ${item.width}px) ${c.kind}: ${c.el} ${c.scrollWidth ? `scrollW=${c.scrollWidth} > clientW=${c.clientWidth}` : `${c.elBox || ''} vs ${c.ancestor || ''} ${c.ancestorBox || ''}`}`);
        }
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
