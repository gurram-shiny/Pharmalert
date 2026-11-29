import assert from 'node:assert/strict';
import test from 'node:test';
import {ingredients,passages,search} from '../../label-search/search.ts';
import corpus from '../../ml-research/corpus.json' with {type:'json'};

test('Research search accepts only known, distinct medicine ingredients',()=>{
  assert.deepEqual(ingredients(['Zocor','Digoxin']),['simvastatin','digoxin']);
  assert.throws(()=>ingredients(['Zocor','Simvastatin']));
  assert.throws(()=>ingredients(['Private free text','Digoxin']));
});
test('Passage retrieval returns only exact text from the bundled interaction section',()=>{
  const section=corpus.find(x=>x.drug==='simvastatin')!.sections.drug_interactions!;
  const evidence=passages(section,'digoxin');
  assert.ok(evidence.length);
  for(const quote of evidence){assert.ok(section.includes(quote));assert.match(quote,/\bdigoxin\b/i);}
  assert.equal(passages(section,'digoxi').length,0);
});
test('Already verified pairs bypass external lookup and inference',async()=>{
  const result=await search(['Zocor','gemfibrozil'],AbortSignal.abort());
  assert.match(result.message,/verified rule/);
  assert.deepEqual(result.candidates,[]);
});
