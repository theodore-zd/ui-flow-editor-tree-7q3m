<script>
 import {BaseEdge,EdgeLabel,getSmoothStepPath} from '@xyflow/svelte';
 let {id,sourceX,sourceY,targetX,targetY,sourcePosition,targetPosition,label,labelStyle,style,markerEnd,markerStart,interactionWidth,data,selected}= $props();
 let fallback = $derived(getSmoothStepPath({sourceX,sourceY,targetX,targetY,sourcePosition,targetPosition,offset:28,borderRadius:8}));
 let routePath = $derived(data?.route?.length>1 ? `M ${data.route.map((point)=>`${point.x},${point.y}`).join(' L ')}` : fallback[0]);
 let labelX = $derived(data?.route?.length>1 ? data.route[Math.floor(data.route.length/2)].x : fallback[1]);
 let labelY = $derived(data?.route?.length>1 ? data.route[Math.floor(data.route.length/2)].y : fallback[2]);
</script>
<BaseEdge {id} path={routePath} {style} {markerEnd} {markerStart} {interactionWidth}/>
{#if label && selected}<EdgeLabel x={labelX} y={labelY} {labelStyle} selectEdgeOnClick><span>{label}</span></EdgeLabel>{/if}
<style>
span{display:block;background:#1a2a34;border:1px solid #42606f;border-radius:5px;padding:3px 6px;color:#e8f2f7;font:600 12px/1.25 Inter,ui-sans-serif,system-ui;white-space:nowrap;box-shadow:0 2px 8px #0006}
:global(.svelte-flow__edge-interaction){pointer-events:stroke!important}
</style>
