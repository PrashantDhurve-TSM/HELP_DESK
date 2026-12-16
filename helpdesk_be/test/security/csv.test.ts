import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escapeCsvCell } from '../../src/common/utils/csv.js';

// Proves B1: a hostile ticket title can no longer become a spreadsheet
// formula when the export is opened in Excel or Google Sheets.
test('B1 CSV formula cells are neutralized', () => {
  assert.equal(escapeCsvCell('=cmd'), `"'=cmd"`);
  assert.equal(escapeCsvCell('+1-2'), `"'+1-2"`);
  assert.equal(escapeCsvCell('@SUM(A1)'), `"'@SUM(A1)"`);
  assert.equal(escapeCsvCell('normal'), '"normal"');
  assert.equal(escapeCsvCell('a,b'), '"a,b"');
  assert.equal(escapeCsvCell('say "hi"'), '"say ""hi"""');
});
