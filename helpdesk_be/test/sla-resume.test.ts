import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pauseResumeUpdate } from '../src/common/utils/slaCalculator.js';

// C-Q1 proof: the shared resume math shifts both due dates by the exact
// paused span and keeps pausedTotalMs cumulative, and never invents dates
// for tickets that never got deadlines.
test('pause-resume shifts due dates by the pause span', () => {
  const pausedAt = new Date('2026-01-01T10:00:00Z');
  const firstReply = new Date('2026-01-01T14:00:00Z');
  const solve = new Date('2026-01-01T18:00:00Z');
  const resumeAt = new Date('2026-01-01T13:30:00Z');
  const { pauseMs, updates } = pauseResumeUpdate(
    { pausedAt, pausedTotalMs: 60 * 60 * 1000, firstReplyDueAt: firstReply, solveDueAt: solve },
    resumeAt,
  );
  assert.equal(pauseMs, 3.5 * 60 * 60 * 1000);
  assert.equal(updates.pausedAt, undefined);
  assert.equal(updates.pausedTotalMs, 4.5 * 60 * 60 * 1000);
  assert.equal(updates.firstReplyDueAt?.getTime(), firstReply.getTime() + pauseMs);
  assert.equal(updates.solveDueAt?.getTime(), solve.getTime() + pauseMs);
});

test('pause-resume with no pause or deadlines is a no-op', () => {
  const { pauseMs, updates } = pauseResumeUpdate(
    { pausedTotalMs: 0, firstReplyDueAt: undefined, solveDueAt: undefined },
    new Date(),
  );
  assert.equal(pauseMs, 0);
  assert.equal(updates.firstReplyDueAt, undefined);
  assert.equal(updates.solveDueAt, undefined);
  assert.equal(updates.pausedTotalMs, 0);
});
