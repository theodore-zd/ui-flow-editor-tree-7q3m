export const deviceSizes = { desktop: {width:1440,height:900}, phone:{width:390,height:844} };
export function mockupDesigns(value) {
 const result={...value};
 if(value?.elements) {
  const key=value.width<=600?'phone':'desktop';
  result[key]??={width:value.width,height:value.height,elements:structuredClone(value.elements)};
 }
 delete result.elements;delete result.width;delete result.height;
 return result;
}
export function snapAxis(value,size,limit,others,enabled=true) {
 const bounded=Math.max(0,Math.min(limit-size,value));
 if(!enabled)return {value:bounded,guide:null};
 let snapped=Math.round(bounded/8)*8, guide=null, distance=7;
 for(const target of [0,limit/2,limit,...others])for(const offset of [0,size/2,size]){
  const candidate=target-offset,d=Math.abs(candidate-bounded);
  if(candidate>=0&&candidate<=limit-size&&d<distance){distance=d;snapped=candidate;guide=target}
 }
 return {value:Math.max(0,Math.min(limit-size,snapped)),guide};
}
