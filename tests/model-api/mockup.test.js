import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mockupDesigns,snapAxis} from '../../src/lib/mockup.js';
test('legacy mockups migrate into matching device without losing elements',()=>{
 const old={width:390,height:844,elements:[{id:'a',label:'Login'}]};
 assert.deepEqual(mockupDesigns(old),{phone:old});
 assert.deepEqual(mockupDesigns({desktop:{elements:[]},phone:old}).phone,old);
});
test('snapping aligns edges and centers, supports grid and bypass, clamps bounds',()=>{
 assert.deepEqual(snapAxis(97,40,500,[100]),{value:100,guide:100});
 assert.equal(snapAxis(81,40,500,[100]).value,80);
 assert.equal(snapAxis(37,40,500,[]).value,40);
 assert.equal(snapAxis(37,40,500,[],false).value,37);
 assert.equal(snapAxis(600,40,500,[]).value,460);
});
