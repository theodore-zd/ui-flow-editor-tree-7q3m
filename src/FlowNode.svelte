<script>
 import {Handle,Position} from '@xyflow/svelte';
 let {data,selected=false,type='state'}= $props();
 const iconFor=(kind)=>kind==='overlay'?'▱':kind==='external'?'↗':'▣';
</script>
{#each data.inputs||[] as port (port.id)}<Handle id={`in-${port.id}`} type="target" position={Position.Left} style={`top:${port.top}%`}/>{/each}
{#if type==='change'}<Handle id="change-in" type="target" position={Position.Left}/>{/if}
<div class={`card${type==='decision'?' decision-node':''}${type==='start'?' terminal-node start-node':''}${type==='end'?' terminal-node end-node':''}${selected?' selected':''}${data.dimmed?' dimmed':''}${data.focused?' focused':''}${data.status==='proposed'?' proposed':''}${data.status==='deprecated'?' deprecated':''}${data.kind==='overlay'?' overlay':''}${data.kind==='external'?' external':''}`} style={`height:${data.height||76}px`}>
 <div class="title">{#if type==='state'}<span class="kind-icon" aria-hidden="true">{iconFor(data.kind)}</span>{/if}{data.label}<span class={`status-dot ${data.status}`} title={data.status} aria-label={data.status}></span></div>
 {#if data.variableChips?.length}<div class="state-changes" aria-label="View variables">{#each data.variableChips as change}<span class="change-pill">{change}</span>{/each}</div>{/if}
</div>
{#if type==='state'&&data.hasChanges}<Handle id="change-out" type="source" position={Position.Right} style="top:0%"/>{/if}
{#each data.outputs||[] as port (port.id)}<Handle id={`out-${port.id}`} type="source" position={Position.Right} style={`top:${port.top}%`}/>{/each}
<style>
.card{width:190px;min-height:76px;border:1px solid var(--theme-node-border);border-radius:8px;background:var(--theme-node);padding:11px 12px;box-shadow:0 5px 16px #0004;color:var(--theme-text);transition:opacity .12s,filter .12s,box-shadow .12s,border-color .12s}.card.selected,.card.focused{outline:2px solid #82d8f4;box-shadow:0 0 0 4px #4db4d522,0 5px 16px #0004}.card.dimmed{opacity:.24;filter:saturate(.45)}.card.proposed{border-color:var(--theme-warning)}.card.deprecated{border-color:#858d92;opacity:.72}.card.overlay{border-style:dashed;border-radius:18px;background:#27333f}.card.external{border-color:#b69be1;background:#2b2738}.title{display:flex;align-items:center;gap:7px;font-weight:650;font-size:13px}.kind-icon{color:#a0e2f4;font-size:12px}.overlay .kind-icon{color:#f2ca83}.external .kind-icon{color:#d0bafa}
.state-changes{display:flex;flex-wrap:wrap;gap:4px;margin-top:7px}.change-pill{border-radius:999px;padding:2px 7px;font-size:9px;line-height:1.35;white-space:nowrap;background:#342d20;color:#f0c77e;border:1px solid #66502a}.status-dot{margin-left:auto;width:7px;height:7px;border-radius:50%;background:#5eaf83}.status-dot.proposed{background:#d69b49}.status-dot.deprecated{background:#778187}
.change-node{width:auto;min-width:150px;max-width:210px;min-height:42px!important;height:auto!important;padding:8px 11px;border-radius:999px;border-color:#907241;background:#2b281f}.change-node .title{font-size:11px}.change-node .status-dot{display:none}
.decision-node{width:156px;height:96px!important;min-height:96px;border-radius:4px;transform:rotate(45deg);display:grid;place-items:center;background:var(--node-decision,#332e24);border-color:var(--decision-border,#d9ad5d)}.decision-node .title{transform:rotate(-45deg);max-width:112px;text-align:center}.terminal-node{width:140px;height:58px!important;min-height:58px;border-radius:999px;background:var(--node-terminal,#21313a)}
:global(.svelte-flow__handle){z-index:10}
</style>
