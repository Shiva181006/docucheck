/**
 * Central editable configuration for portfolio links, author branding,
 * and repository-verified test/metric values.
 *
 * Update `tests.serverTests` / `tests.clientTests` whenever you add or remove tests,
 * and replace `measuredMetrics.extractionAccuracy` once you benchmark on N fake docs.
 */
export const PROJECT_CONFIG = {
  authorName: '[Your Name]',
  links: {
    github: 'https://github.com/your-username/docucheck',
    architecture: 'https://github.com/your-username/docucheck#architecture-diagram',
    linkedin: 'https://linkedin.com/in/your-handle',
    portfolio: 'https://your-portfolio.example.com',
  },
  demoAccount: {
    email: 'demo@docucheck.example',
  },
  tests: {
    // Verified by running `cd server; npm test` (55 passing) and `cd client; npm test` (9 passing)
    serverTests: 55,
    clientTests: 9,
  },
  measuredMetrics: {
    // Placeholder until you run a benchmark script across N synthetic documents
    extractionAccuracy: 'Benchmark pending (measure on N synthetic docs)',
  },
};
