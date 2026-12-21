<script>
 import {useSvelteFlow} from '@xyflow/svelte';
 let {layoutVersion=0}= $props();
 const flow=useSvelteFlow();
 $effect(()=>{layoutVersion;const timer=setTimeout(()=>flow.fitView({padding:0.16,duration:180}),120);return ()=>clearTimeout(timer);});
</script>
