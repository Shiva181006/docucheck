/**
 * Central editable configuration for portfolio links, author branding,
 * and repository-verified test/metric values.
 *
 * Update `tests.serverTests` / `tests.clientTests` whenever you add or remove tests,
 * and replace `measuredMetrics.extractionAccuracy` once you benchmark on N fake docs.
 */
export const PROJECT_CONFIG = {
  authorName: 'Shiva Kasaudhan',
  links: {
    github: 'https://github.com/Shiva181006/docucheck',
    architecture: 'https://github.com/Shiva181006/docucheck#system-architecture',
    liveDemo: 'https://docucheck-rosy.vercel.app',
    linkedin: 'https://www.linkedin.com/in/shiva-kasaudhan-153858241/',
    portfolio: 'https://shiva-portfolio-pi-nine.vercel.app/',
  },
  demoAccount: {
    email: 'demo@docucheck.example',
  },
  tests: {
    // Verified by running `cd server; npm test` (56 passing) and `cd client; npm test` (9 passing)
    serverTests: 56,
    clientTests: 9,
  },
  measuredMetrics: {
    // Placeholder until you run a benchmark script across N synthetic documents
    extractionAccuracy: 'Benchmark pending (measure on N synthetic docs)',
  },
};
