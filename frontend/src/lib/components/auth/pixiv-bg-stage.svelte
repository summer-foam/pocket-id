<script lang="ts">
	import { pixivBgStore } from './pixiv-bg-store.svelte.ts';

	let layers = $state<[string, string]>(['', '']);
	let activeSlot = $state<0 | 1>(0);
	let leavingSlot = $state<0 | 1 | -1>(-1);
	let loadedId = $state<string>('');
	let hasPainted = $state(false);

	$effect(() => {
		const slide = pixivBgStore.current;
		if (!slide || slide.id === loadedId) return;

		const nextSlot: 0 | 1 = activeSlot === 0 ? 1 : 0;
		const prevSlot = activeSlot;
		const targetUrl = slide.imageUrl;
		const targetId = slide.id;
		const isFirstPaint = !hasPainted;

		let cancelled = false;
		const commit = () => {
			if (cancelled) return;
			const nextLayers: [string, string] = [...layers];
			nextLayers[nextSlot] = targetUrl;
			layers = nextLayers;
			leavingSlot = isFirstPaint ? -1 : prevSlot;
			activeSlot = nextSlot;
			loadedId = targetId;
			hasPainted = true;
		};

		const img = new Image();
		img.fetchPriority = isFirstPaint ? 'high' : 'auto';
		img.onload = commit;
		img.src = targetUrl;

		if (img.complete && img.naturalWidth > 0) {
			commit();
		}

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
					leavingSlot === -1 && activeSlot === slot && 'is-initial',
					activeSlot === slot && 'is-active',
					leavingSlot === slot && activeSlot !== slot && 'is-leaving'
				]}
				style:background-image={`url("${layers[slot]}")`}
			></div>
		{/if}
	{/each}
	<div class="pixiv-bg-vignette"></div>
</div>
