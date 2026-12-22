import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeFlow, validate, mermaid, diffFlows, seed } from '../../src/lib/flow.js';
test('normalization preserves roundtrip fields and tolerates malformed structures in validation',()=>{
 const f=normalizeFlow({...structuredClone(seed), states:[{id:'a',label:'A',stateChanges:['one']}],transitions:undefined,stateChanges:[]});
 assert.equal(f.stateChanges[0].viewId,'a'); assert.deepEqual(validate({...f,transitions:[null]}).errors.map(x=>x.code),['transition_shape']);
 assert.ok(validate({schemaVersion:1,states:[null]}).errors.length);
});
test('Mermaid escapes node IDs and labels safely',()=>{
 const f={schemaVersion:1,states:[{id:'a-b',label:'A "quoted"'}],transitions:[{id:'t',from:'a-b',to:'a-b',label:'x|y\nz'}]};
 const m=mermaid(f); assert.match(m,/a_b\["A \\\"quoted\\\""\]/); assert.doesNotMatch(m,/\|y\nz/);
});
test('diff reports added changed and removed records against seed',()=>{
 const f=structuredClone(seed); f.states.find(s=>s.id==='loading').label='Changed'; f.states=f.states.filter(s=>s.id!=='session-recovery'); f.states.push({...seed.states[0],id:'new',label:'New'});
 const d=diffFlows(seed,f); assert.ok(d.added.some(x=>x.id==='new')); assert.ok(d.changed.some(x=>x.id==='loading')); assert.ok(d.removed.some(x=>x.id==='session-recovery'));
});
test('diff ignores diagram coordinates and cable routing metadata',()=>{
 const f=structuredClone(seed); f.states[0].position.x+=200; f.transitions[0].route=[{x:1,y:2}];
 const d=diffFlows(seed,f); assert.deepEqual(d,{added:[],changed:[],removed:[]});
});
test('validation returns stable shape errors for malformed collections and records',()=>{
 const result=validate({schemaVersion:1,states:[null],transitions:[null],stateChanges:[null]});
 assert.deepEqual(result.errors.map(x=>x.code),['state_shape','transition_shape','state_change_shape']);
 assert.equal(normalizeFlow(null),null);
});
test('validation reports non-array collections without throwing',()=>{
 const result=validate({schemaVersion:1,states:{},transitions:{},stateChanges:{}});
 assert.deepEqual(result.errors.map(x=>x.code),['states_shape','empty_flow','transitions_shape','state_changes_shape']);
});
test('validation warns about duplicate transitions, orphan states and unreachable states',()=>{
 const flow={schemaVersion:1,states:[{id:'entry',label:'Entry',entry:true},{id:'next',label:'Next'},{id:'orphan',label:'Orphan'}],transitions:[{id:'go',from:'entry',to:'next',label:'go'},{id:'go-copy',from:'entry',to:'next',label:'go'}],stateChanges:[]};
 const result=validate(flow);
 assert.deepEqual(result.errors,[]);
 assert.deepEqual(result.warnings.map((item)=>item.code),['duplicate_transition','orphan_state','unreachable_state']);
});
