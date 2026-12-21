<script>
 import {Handle,Position} from '@xyflow/svelte';
 let {data,selected=false}= $props();
 const iconFor=(kind)=>kind==='overlay'?'▱':kind==='external'?'↗':'▣';
</script>
{#each data.inputs||[] as port (port.id)}<Handle id={`in-${port.id}`} type="target" position={Position.Left} style={`top:${port.top}%`}/>{/each}
<div class={`card${selected?' selected':''}${data.dimmed?' dimmed':''}${data.focused?' focused':''}${data.status==='proposed'?' proposed':''}${data.status==='deprecated'?' deprecated':''}${data.kind==='overlay'?' overlay':''}${data.kind==='external'?' external':''}`} style={`height:${data.height}px`}>
 <div class="title"><span class="kind-icon" aria-hidden="true">{iconFor(data.kind)}</span>{data.label}</div><div class="meta">{data.kind}{data.group?` · ${data.group}`:''}</div>{#if data.notes}<div class="note-preview">{data.notes}</div>{/if}<span class="badge">{data.status}</span>
</div>
{#each data.outputs||[] as port (port.id)}<Handle id={`out-${port.id}`} type="source" position={Position.Right} style={`top:${port.top}%`}/>{/each}
<style>
.card{width:208px;min-height:104px;border:1px solid #427b98;border-radius:8px;background:#1b2933;padding:13px 14px;box-shadow:0 8px 24px #0005;color:#edf4f7;transition:opacity .12s,filter .12s,box-shadow .12s,border-color .12s}.card.selected,.card.focused{outline:2px solid #72c9e8;box-shadow:0 0 0 5px #4db4d522,0 8px 24px #0005}.card.dimmed{opacity:.24;filter:saturate(.45)}.card.proposed{border-color:#d59a4b}.card.deprecated{border-color:#777;opacity:.72}.card.overlay{border-style:dashed;border-radius:18px;background:#222c39}.card.external{border-color:#a68bd1;background:#272333}.title{display:flex;align-items:center;gap:7px;font-weight:650;font-size:14px}.kind-icon{color:#8bd3e8;font-size:12px}.overlay .kind-icon{color:#efbd70}.external .kind-icon{color:#c2a8f0}.meta{color:#a3b4be;margin-top:7px;font-size:11px}.badge{display:inline-block;margin-top:9px;font-size:10px;color:#b9cad4;text-transform:capitalize}.proposed .badge{color:#efbd70}
.note-preview{margin-top:6px;color:#c0d0d8;font-size:10px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.card:has(.note-preview){min-height:126px}
</style>
