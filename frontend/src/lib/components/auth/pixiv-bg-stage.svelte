<script lang="ts">
	import { pixivBgStore } from './pixiv-bg-store.svelte.ts';

	let layers = $state<[string, string]>(['', '']);
	let activeSlot = $state<0 | 1>(0);
	let leavingSlot = $state<0 | 1 | -1>(-1);
	let loadedId = $state<string>('');

	$effect(() => {
		const slide = pixivBgStore.current;
		if (!slide || slide.id === loadedId) return;

		const nextSlot: 0 | 1 = activeSlot === 0 ? 1 : 0;
		const prevSlot = activeSlot;
		const targetUrl = slide.imageUrl;
		const targetId = slide.id;

		let cancelled = false;
		const img = new Image();
		img.onload = () => {
			if (cancelled) return;
			const nextLayers: [string, string] = [...layers];
			nextLayers[nextSlot] = targetUrl;
			layers = nextLayers;
			leavingSlot = prevSlot;
			activeSlot = nextSlot;
			loadedId = targetId;
		};
		img.src = targetUrl;

		return () => {
			cancelled = true;
		};
	});
</script>

<div class="pixiv-bg-stage pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
	{#each [0, 1] as slot (slot)}
		{#if layers[slot]}
			<div
				class={[
					'pixiv-bg-layer',
					activeSlot === slot && 'is-active',
					leavingSlot === slot && activeSlot !== slot && 'is-leaving'
				]}
				style:background-image={`url("${layers[slot]}")`}
			></div>
		{/if}
	{/each}
	<div class="pixiv-bg-vignette"></div>
</div>
