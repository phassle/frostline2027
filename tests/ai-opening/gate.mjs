import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Microsoft PICT /o:2 from the upstream revision named in evidence/SOURCE.txt.
// Replayed bytes are not a fresh Microsoft PICT invocation.
const digest = value => createHash('sha256').update(value).digest('hex');
export const recordedMatrixSha = '298425ed1daca69cb907e603c67870a115283a584534cc52b15cef5e27e6eeae';
const recordedModelSha = '42bbfa2403db0104bb6180c65983f9ca1e6f05568c788d4be17253067ca08c31';
export function verifyRecordedPict(tsv, model) {
  assert.equal(digest(model), recordedModelSha, 'Model changed; regenerate and re-seal the PICT matrix');
  assert.equal(digest(tsv), recordedMatrixSha, 'Recorded Microsoft PICT bytes changed; regenerate and re-seal');
}

export function pairedResultChecks(results, promotion) {
  return {
    pairedNet: results.pairedNet >= promotion.minFreshPairedNet,
    regressions: results.regressions <= promotion.maxFreshRegressions,
    fastLosses: results.addedFastLosses <= promotion.maxAddedFastLosses,
    timeouts: results.addedTimeouts <= promotion.maxAddedTimeouts,
    refineryRaids: results.raidNet >= promotion.minRaidPairedNet,
  };
}

export function promotionDecision(checks) {
  const required = ['pairedNet', 'regressions', 'fastLosses', 'timeouts', 'refineryRaids',
    'microsoftPictVerified', 'knownRaidReferenceLosses', 'knownRaidNoRegression', 'legalAndResourceInvariants',
    'originalRaidFixturesRecovered', 'finalistBrowserPlaytestVerified', 'fullRun'];
  const blocked = required.filter(k => checks[k] !== true);
  return {decision: blocked.length ? 'hold' : 'ready for human release review', blocked};
}

export function legalAndResourceInvariants(rows) {
  return rows.length > 0 && rows.every(row => row.wave === 0 &&
    row.cash.length === 2 && row.cash.every(n => Number.isFinite(n) && n >= -1e-7) &&
    row.audit.every(a => Number.isFinite(a.spent) && (a.accepted
      ? a.spent === a.expected && (a.op !== 'repair' || (a.restored > 0 && a.spent > 0))
      : a.spent === 0)));
}
