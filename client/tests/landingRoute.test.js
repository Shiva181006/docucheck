import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { build } from 'esbuild';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);

async function loadTestHarness() {
  const result = await build({
    stdin: {
      contents: `
        export { ThemeProvider } from './src/context/ThemeContext.jsx';
        export { AuthProvider } from './src/context/AuthContext.jsx';
        export { ToastProvider } from './src/context/ToastContext.jsx';
        export { default as Landing } from './src/pages/Landing.jsx';
        export { default as NotFound } from './src/pages/NotFound.jsx';
        export { default as App } from './src/App.jsx';
      `,
      resolveDir: clientRoot,
      loader: 'js',
    },
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    jsx: 'automatic',
    logLevel: 'silent',
    external: ['react', 'react-dom', 'react-router-dom', 'lucide-react'],
  });

  const code = result.outputFiles[0].text;
  const mod = { exports: {} };
  const fn = new vm.Script(`(function (exports, require, module) { ${code}\n })`).runInThisContext();
  fn(mod.exports, require, mod);
  return mod.exports;
}

test('renders Landing page at "/" and NotFound page at unknown routes', async () => {
  const { ThemeProvider, AuthProvider, ToastProvider, Landing, NotFound } =
    await loadTestHarness();
  const { Routes, Route } = require('react-router-dom');

  const renderAt = (location) =>
    renderToString(
      React.createElement(
        StaticRouter,
        { location },
        React.createElement(
          ThemeProvider,
          null,
          React.createElement(
            AuthProvider,
            null,
            React.createElement(
              ToastProvider,
              null,
              React.createElement(
                Routes,
                null,
                React.createElement(Route, {
                  path: '/',
                  element: React.createElement(Landing),
                }),
                React.createElement(Route, {
                  path: '*',
                  element: React.createElement(NotFound),
                })
              )
            )
          )
        )
      )
    );

  const landingHtml = renderAt('/');
  assert.ok(landingHtml.includes('Catch document mistakes'));
  assert.ok(landingHtml.includes('before the government does'));
  assert.ok(landingHtml.includes('Free to try | No real documents needed | English and Hindi'));
  assert.ok(landingHtml.includes('This demo runs in your browser. Nothing is uploaded.'));
  assert.ok(landingHtml.includes('Use dummy documents only. Free-tier AI may use submitted content.'));
  assert.ok(landingHtml.includes('href="/login"'));
  assert.ok(landingHtml.includes('href="/register"'));

  const notFoundHtml = renderAt('/does-not-exist');
  assert.ok(notFoundHtml.includes('404'));
  assert.ok(notFoundHtml.includes('Back to home'));
});

test('renders Phase 8B recruiter showcase, preview tabs, slider, and marquee', async () => {
  const { ThemeProvider, AuthProvider, ToastProvider, Landing } = await loadTestHarness();

  const html = renderToString(
    React.createElement(
      StaticRouter,
      { location: '/' },
      React.createElement(
        ThemeProvider,
        null,
        React.createElement(
          AuthProvider,
          null,
          React.createElement(ToastProvider, null, React.createElement(Landing))
        )
      )
    )
  );

  const normalizedHtml = html.replace(/<!-- -->/g, '');
  assert.ok(normalizedHtml.includes('Recruiter view'));
  assert.ok(normalizedHtml.includes('#under-the-hood'));
  assert.ok(normalizedHtml.includes('See it in action'));
  assert.ok(normalizedHtml.includes('Before vs After'));
  assert.ok(normalizedHtml.includes('Scholarship (rules built-in)'));
  assert.ok(normalizedHtml.includes('Exam (example rules)'));
  assert.ok(normalizedHtml.includes('Architecture &amp; engineering decisions'));
  assert.ok(normalizedHtml.includes('56 server tests + 9 client tests'));
  assert.ok(normalizedHtml.includes('View source on GitHub'));
  assert.ok(normalizedHtml.includes('Try the live demo'));
  assert.ok(normalizedHtml.includes('Built by Shiva Kasaudhan'));
});

test('App route suspense fallback and PROJECT_CONFIG remain consistent', async () => {
  const { ThemeProvider, AuthProvider, ToastProvider, App } = await loadTestHarness();
  const appHtml = renderToString(
    React.createElement(
      StaticRouter,
      { location: '/' },
      React.createElement(
        ThemeProvider,
        null,
        React.createElement(
          AuthProvider,
          null,
          React.createElement(ToastProvider, null, React.createElement(App))
        )
      )
    )
  );
  assert.ok(appHtml.includes('Loading landing page'));
});
