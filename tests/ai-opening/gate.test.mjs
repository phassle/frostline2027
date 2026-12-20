import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';
import {verifyRecordedPict,pairedResultChecks,promotionDecision,legalAndResourceInvariants} from './gate.mjs';
const model=fs.readFileSync(new URL('./opening-model.pict',import.meta.url));
const matrix=fs.readFileSync(new URL('./evidence/microsoft-pict-matrix.tsv',import.meta.url));
test('exact bytes from Microsoft PICT replay; altered matrix or model fails',()=>{
  assert.doesNotThrow(()=>verifyRecordedPict(matrix,model));
  assert.throws(()=>verifyRecordedPict(Buffer.concat([matrix,Buffer.from('x')]),model),/matrix|Microsoft PICT/);
  assert.throws(()=>verifyRecordedPict(matrix,Buffer.concat([model,Buffer.from('x')])),/Model changed/);
});
const threshold={minFreshPairedNet:2,maxFreshRegressions:0,maxAddedFastLosses:0,maxAddedTimeouts:0,minRaidPairedNet:1};
const healthy={pairedNet:2,regressions:0,addedFastLosses:0,addedTimeouts:0,raidNet:1};
const hypothetical={...pairedResultChecks(healthy,threshold),microsoftPictVerified:true,knownRaidReferenceLosses:true,knownRaidNoRegression:true,
  legalAndResourceInvariants:true,originalRaidFixturesRecovered:true,finalistBrowserPlaytestVerified:true,fullRun:true};
test('extra timeouts and fast losses block apparent match gains',()=>{
  const results=pairedResultChecks({...healthy,addedTimeouts:1,addedFastLosses:1},threshold);
  assert.deepEqual(promotionDecision({...hypothetical,...results}),{decision:'hold',blocked:['fastLosses','timeouts']});
});
test('unproven historical losses, honest browser verification, and missing evidence fail closed',()=>{
  assert.equal(promotionDecision(hypothetical).decision,'ready for human release review');
  const {finalistBrowserPlaytestVerified,...missing}=hypothetical;
  const rejected=promotionDecision({...missing,originalRaidFixturesRecovered:false,fullRun:false});
  assert.equal(rejected.decision,'hold');
  assert.deepEqual(rejected.blocked,['originalRaidFixturesRecovered','finalistBrowserPlaytestVerified','fullRun']);
});

test('greedy screening can never authorize promotion',()=>{
  assert.deepEqual(promotionDecision({...hypothetical,microsoftPictVerified:false}),{decision:'hold',blocked:['microsoftPictVerified']});
});

test('measured receipts must be legal; empty evidence, overcharge and rejected debit fail',()=>{
  const match={wave:0,cash:[0,12],audit:[{op:'buy',accepted:true,spent:70,expected:70}]};
  assert.equal(legalAndResourceInvariants([match]),true);
  assert.equal(legalAndResourceInvariants([]),false);
  assert.equal(legalAndResourceInvariants([{...match,audit:[{...match.audit[0],spent:71}]}]),false);
  assert.equal(legalAndResourceInvariants([{...match,audit:[{...match.audit[0],accepted:false}]}]),false);
  assert.equal(legalAndResourceInvariants([{...match,cash:[-1,12]}]),false);
});
