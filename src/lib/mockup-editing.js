const editable = (elements, ids) => elements.filter(e => ids.includes(e.id) && !e.locked && !e.hidden);
export function moveElements(elements, ids, dx, dy, board) {
 const moving=editable(elements,ids);if(!moving.length)return elements;
 dx=Math.max(-Math.min(...moving.map(e=>e.x)),Math.min(board.width-Math.max(...moving.map(e=>e.x+e.width)),dx));
 dy=Math.max(-Math.min(...moving.map(e=>e.y)),Math.min(board.height-Math.max(...moving.map(e=>e.y+e.height)),dy));
 const keys=new Set(moving.map(e=>e.id));
 return elements.map(e=>keys.has(e.id)?{...e,x:e.x+dx,y:e.y+dy}:e);
}
export function duplicateElements(elements, ids, board) {
 const source=elements.filter(e=>ids.includes(e.id));if(!source.length)return {elements,ids:[]};
 const dx=Math.min(16,board.width-Math.max(...source.map(e=>e.x+e.width))),dy=Math.min(16,board.height-Math.max(...source.map(e=>e.y+e.height)));
 const copies=source.map(e=>({...e,id:crypto.randomUUID(),x:e.x+dx,y:e.y+dy,locked:false}));
 return {elements:[...elements,...copies],ids:copies.map(e=>e.id)};
}
export function alignElements(elements, ids, mode) {
 const moving=editable(elements,ids);if(moving.length<2)return elements;
 const left=Math.min(...moving.map(e=>e.x)),right=Math.max(...moving.map(e=>e.x+e.width)),top=Math.min(...moving.map(e=>e.y)),bottom=Math.max(...moving.map(e=>e.y+e.height));
 const keys=new Set(moving.map(e=>e.id));
 return elements.map(e=>!keys.has(e.id)?e:{...e,...(mode==='left'?{x:left}:mode==='center'?{x:(left+right-e.width)/2}:mode==='right'?{x:right-e.width}:mode==='top'?{y:top}:mode==='middle'?{y:(top+bottom-e.height)/2}:{y:bottom-e.height})});
}
export function distributeElements(elements, ids, direction) {
 const moving=editable(elements,ids);if(moving.length<3)return elements;
 const axis=direction==='horizontal'?'x':'y',size=axis==='x'?'width':'height',sorted=[...moving].sort((a,b)=>a[axis]-b[axis]);
 const first=sorted[0][axis],last=sorted.at(-1)[axis]+sorted.at(-1)[size],gap=(last-first-sorted.reduce((sum,e)=>sum+e[size],0))/(sorted.length-1),positions=new Map();
 let cursor=first;for(const item of sorted){positions.set(item.id,cursor);cursor+=item[size]+gap}
 return elements.map(e=>positions.has(e.id)?{...e,[axis]:positions.get(e.id)}:e);
}
