import {test} from 'node:test';
import assert from 'node:assert/strict';
import {moveElements,duplicateElements,alignElements,distributeElements} from '../../src/lib/mockup-editing.js';
const board={width:400,height:300};
const elements=()=>[
 {id:'a',x:20,y:20,width:60,height:40},
 {id:'b',x:140,y:100,width:80,height:60},
 {id:'c',x:300,y:240,width:60,height:40},
 {id:'locked',x:0,y:0,width:40,height:40,locked:true}
];
test('group move preserves relative positions and clamps as one group; locked elements stay put',()=>{
 const result=moveElements(elements(),['a','b','locked'],300,-80,board);
 assert.deepEqual(result.map(e=>[e.x,e.y]),[[200,0],[320,80],[300,240],[0,0]]);
});
test('duplicates get unique IDs, remain in bounds, and unlock copies without changing original',()=>{
 const original=elements(),result=duplicateElements(original,['c','locked'],board);
 assert.equal(result.elements.length,6);
 assert.equal(new Set(result.elements.map(e=>e.id)).size,6);
 assert.equal(result.ids.length,2);
 assert.equal(result.elements[4].y,256);
 assert.equal(result.elements[5].locked,false);
 assert.deepEqual(original,elements());
});
test('alignment targets selection bounds; hidden and locked components stay unchanged',()=>{
 const values=elements();values[2].hidden=true;
 const result=alignElements(values,['a','b','c','locked'],'right');
 assert.equal(result[0].x,160);assert.equal(result[1].x,140);
 assert.deepEqual(result[2],values[2]);assert.deepEqual(result[3],values[3]);
 assert.equal(alignElements(values,['a','b'],'middle')[0].y,70);
});
test('distribution keeps outer elements fixed and produces equal gaps with different widths',()=>{
 const values=elements(),result=distributeElements(values,['a','b','c'],'horizontal');
 assert.equal(result[0].x,20);assert.equal(result[2].x,300);
 assert.equal(result[1].x,150);
 assert.equal(result[1].x-result[0].x-result[0].width,result[2].x-result[1].x-result[1].width);
 assert.deepEqual(distributeElements(values,['a','b'],'vertical'),values);
});
