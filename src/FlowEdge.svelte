<script>
 import {BaseEdge,EdgeLabel,getSmoothStepPath} from '@xyflow/svelte';
 let {id,sourceX,sourceY,targetX,targetY,sourcePosition,targetPosition,label,labelStyle,style,markerEnd,markerStart,interactionWidth,data,selected}= $props();
 let fallback = $derived(getSmoothStepPath({sourceX,sourceY,targetX,targetY,sourcePosition,targetPosition,offset:28,borderRadius:8}));
 let routePath = $derived(data?.route?.length>1 ? `M ${data.route.map((point)=>`${point.x},${point.y}`).join(' L ')}` : fallback[0]);
 let labelX = $derived(data?.route?.length>1 ? data.route[Math.floor(data.route.length/2)].x : fallback[1]);
 let labelY = $derived(data?.route?.length>1 ? data.route[Math.floor(data.route.length/2)].y : fallback[2]);
</script>
<BaseEdge {id} path={routePath} {style} {markerEnd} {markerStart} {interactionWidth}/>
{#if label && selected}<EdgeLabel x={labelX} y={labelY} {labelStyle} selectEdgeOnClick><span>{label}{#if data?.variableLabels?.length}<small>{#each data.variableLabels as variable}<i>{variable}</i>{/each}</small>{/if}</span></EdgeLabel>{/if}
<style>
span{display:block;background:var(--theme-raised);border:1px solid var(--theme-border);border-radius:5px;padding:3px 6px;color:var(--theme-text);font:600 12px/1.25 Inter,ui-sans-serif,system-ui;white-space:nowrap;box-shadow:0 2px 8px #0006}
small{display:flex;gap:4px;margin-top:4px;white-space:normal}i{display:inline-block;border:1px solid #66502a;border-radius:999px;padding:1px 5px;background:#342d20;color:#f0c77e;font:500 9px/1.3 Inter,ui-sans-serif,system-ui;font-style:normal}
:global(.svelte-flow__edge-interaction){pointer-events:stroke!important}
</style>
