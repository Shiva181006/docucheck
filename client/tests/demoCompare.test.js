import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareDemoDates,
  compareDemoNames,
  evaluateDemoComparison,
  normalizeDemoName,
  parseDemoDate,
} from '../src/utils/demoCompare.js';

test('normalizeDemoName strips titles, punctuation, and extra spaces', () => {
  assert.deepEqual(normalizeDemoName('  Mr. Rajesh,  Kumar  '), ['rajesh', 'kumar']);
  assert.deepEqual(normalizeDemoName('Smt. Sunita Devi'), ['sunita', 'devi']);
});

test('compareDemoNames detects exact, partial (initial, spacing, swap, typo), and mismatch', () => {
  assert.equal(compareDemoNames('Rajesh Kumar', 'Mr. Rajesh Kumar').status, 'exact');
  assert.equal(compareDemoNames('Rajesh Kumar Sharma', 'Rajesh K Sharma').status, 'partial');
  assert.equal(compareDemoNames('Mohan Lal', 'Mohanlal').status, 'partial');
  assert.equal(compareDemoNames('Sharma Aarav', 'Aarav Sharma').status, 'partial');
  assert.equal(compareDemoNames('Ramesh Kumar', 'Ramsh Kumar').status, 'partial');
  assert.equal(compareDemoNames('Aarav Sharma', 'Priya Patel').status, 'mismatch');
});

test('parseDemoDate parses valid DD/MM/YYYY and YYYY-MM-DD and rejects invalid dates', () => {
  assert.equal(parseDemoDate('05/03/2001')?.iso, '2001-03-05');
  assert.equal(parseDemoDate('2001-03-05')?.iso, '2001-03-05');
  assert.equal(parseDemoDate('31/02/2001'), null);
  assert.equal(parseDemoDate('2001-13-05'), null);
});

test('compareDemoDates detects exact match and day_month_swap', () => {
  assert.equal(compareDemoDates('05/03/2001', '2001-03-05').status, 'exact');
  assert.equal(compareDemoDates('05/03/2001', '03/05/2001').status, 'day_month_swap');
  assert.equal(compareDemoDates('05/03/2001', '05/03/2002').status, 'different_year');
});

test('evaluateDemoComparison computes readiness score dynamically', () => {
  const clean = evaluateDemoComparison({
    nameA: 'Priya Patel',
    nameB: 'Ms. Priya Patel',
    dobA: '12/11/2002',
    dobB: '2002-11-12',
  });
  assert.equal(clean.readinessScore, 100);

  const swapped = evaluateDemoComparison({
    nameA: 'Aarav Sharma',
    nameB: 'Aarav Sharma',
    dobA: '05/03/2001',
    dobB: '03/05/2001',
  });
  assert.equal(swapped.dateResult.status, 'day_month_swap');
  assert.ok(swapped.readinessScore < 100);
});
