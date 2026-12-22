import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeFlow, validate, mermaid, diffFlows, seed } from '../../src/lib/flow.js';
test('normalization preserves roundtrip fields and tolerates malformed structures in validation',()=>{
 const f=normalizeFlow({schemaVersion:1,states:[{id:'a',label:'A',stateChanges:['one']}],transitions:undefined,stateChanges:[]});
 assert.equal(f.variables[0].label,'one'); assert.deepEqual(validate({...f,transitions:[null]}).errors.map(x=>x.code),['transition_shape']);
 assert.ok(validate({schemaVersion:1,states:[null]}).errors.length);
});
test('legacy state changes migrate into detached variables with view references',()=>{
 const legacy={schemaVersion:1,states:[{id:'view-a',label:'A',stateChanges:['Busy']}],transitions:[],stateChanges:[{id:'v2',viewId:'view-a',label:'Ready'}]};
 const flow=normalizeFlow(legacy);
 assert.deepEqual(flow.stateChanges,[]);
 assert.deepEqual(flow.variables.map(v=>v.id),['v2','view-a-change-1']);
 assert.deepEqual(flow.states[0].variableIds,['v2','view-a-change-1']);
 assert.deepEqual(flow.transitions,[]);
});
test('variables can be unattached and references are validated',()=>{
 const flow=normalizeFlow({schemaVersion:1,states:[{id:'a',label:'A'}],transitions:[],variables:[{id:'unused',label:'Unused'}]});
 assert.deepEqual(validate(flow).errors,[]);
 flow.states[0].variableIds=['missing'];
 assert.ok(validate(flow).errors.some(e=>e.code==='missing_variable'));
});
test('legacy terminal nodes normalize and Mermaid preserves flowchart symbols',()=>{
 const flow=normalizeFlow({schemaVersion:1,states:[{id:'start',label:'Begin',nodeType:'terminal',entry:true},{id:'decision',label:'Ready?',nodeType:'decision'},{id:'end',label:'Finish',nodeType:'terminal'}],transitions:[]});
 assert.deepEqual(flow.states.map(s=>s.nodeType),['start','decision','end']);
 const output=mermaid(flow); assert.match(output,/start\(\["Begin"\]\)/); assert.match(output,/decision\{"Ready\?"\}/); assert.match(output,/end\(\["Finish"\]\)/);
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
test('screen mockups round trip as presentation-only state data',()=>{
 const f=structuredClone(seed); const mockup={width:390,height:844,elements:[{id:'title',type:'text',label:'Welcome',x:20,y:24,width:180,height:40,props:{fontSize:24}}]};
 f.states.find(s=>s.id==='main-menu').mockup=mockup;
 const normalized=normalizeFlow(f); assert.deepEqual(normalized.states.find(s=>s.id==='main-menu').mockup,mockup);
 assert.deepEqual(validate(normalized).errors,[]);
 assert.ok(diffFlows(seed,normalized).changed.some(change=>change.type==='states'&&change.id==='main-menu'));
});
test('validation returns stable shape errors for malformed collections and records',()=>{
 const result=validate({schemaVersion:1,states:[null],transitions:[null],variables:[null]});
 assert.deepEqual(result.errors.map(x=>x.code),['state_shape','transition_shape','variable_shape']);
 assert.equal(normalizeFlow(null),null);
});
test('validation reports non-array collections without throwing',()=>{
 const result=validate({schemaVersion:1,states:{},transitions:{},variables:{}});
 assert.deepEqual(result.errors.map(x=>x.code),['states_shape','empty_flow','transitions_shape']);
});
test('validation warns about duplicate transitions, orphan states and unreachable states',()=>{
 const flow={schemaVersion:1,states:[{id:'entry',label:'Entry',entry:true},{id:'next',label:'Next'},{id:'orphan',label:'Orphan'}],transitions:[{id:'go',from:'entry',to:'next',label:'go'},{id:'go-copy',from:'entry',to:'next',label:'go'}],stateChanges:[]};
 const result=validate(flow);
 assert.deepEqual(result.errors,[]);
 assert.deepEqual(result.warnings.map((item)=>item.code),['duplicate_transition','orphan_state','unreachable_state']);
});
