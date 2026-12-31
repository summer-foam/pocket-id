<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { setModeInstantly } from '#lib/utils/color-theme-util.ts';
	import { userPrefersMode } from 'mode-watcher';
	import { pixivBgStore } from './pixiv-bg-store.svelte.ts';

	const THEME_MODES = ['light', 'dark', 'system'] as const;
	type ThemeMode = (typeof THEME_MODES)[number];

	let avatarFailedIds = $state<Record<string, boolean>>({});

	const currentMode = $derived<ThemeMode>(
		THEME_MODES.includes(userPrefersMode.current as ThemeMode)
			? (userPrefersMode.current as ThemeMode)
			: 'system'
	);

	const modeLabel = $derived(
		currentMode === 'light' ? m.light() : currentMode === 'dark' ? m.dark() : m.system()
	);

	const slide = $derived(pixivBgStore.current);
	const showAvatar = $derived(!!slide?.avatarUrl && !avatarFailedIds[slide.id]);
	const authorInitial = $derived((slide?.author?.trim()?.[0] || 'P').toUpperCase());

	function cycleTheme() {
		const next = THEME_MODES[(THEME_MODES.indexOf(currentMode) + 1) % THEME_MODES.length];
		setModeInstantly(next);
	}

	function markAvatarFailed(id: string) {
		avatarFailedIds = { ...avatarFailedIds, [id]: true };
	}
</script>

<!-- Top-right theme switcher synced with Pocket ID's mode-watcher -->
<button
	type="button"
	class="pixiv-glass-pill fixed top-4 right-4 z-30 inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium text-white transition-[background-color,transform] duration-150 ease-out hover:bg-[rgba(15,18,26,0.76)] active:scale-[0.97] max-sm:w-10 max-sm:justify-center max-sm:px-0 sm:top-5 sm:right-5"
	onclick={cycleTheme}
	title={modeLabel}
	aria-label={modeLabel}
>
	{#if currentMode === 'light'}
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<circle cx="12" cy="12" r="4"></circle>
			<path
				d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"
			></path>
		</svg>
	{:else if currentMode === 'dark'}
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>
		</svg>
	{:else}
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<rect x="2" y="3" width="20" height="14" rx="2"></rect>
			<path d="M8 21h8M12 17v4"></path>
		</svg>
	{/if}
	<span class="max-sm:hidden">{modeLabel}</span>
</button>

<!-- Artwork credit & slideshow control capsule -->
{#if slide}
	<aside
		class="pixiv-glass-pill fixed top-4 right-16 left-4 z-20 flex items-center gap-3 overflow-hidden rounded-[18px] py-2 pr-2.5 pl-3 text-white sm:top-auto sm:right-5 sm:bottom-5 sm:left-auto sm:max-w-[390px] sm:gap-3.5 sm:py-2.5 sm:pr-3 sm:pl-3.5"
		aria-label="Pixiv artwork attribution"
	>
		<a
			href={slide.authorUrl || slide.artworkUrl}
			target="_blank"
			rel="noopener noreferrer"
			class="shrink-0"
			aria-label={slide.author}
		>
			{#if showAvatar}
				<img
					src={slide.avatarUrl}
					alt={slide.author}
					class="size-[34px] rounded-full object-cover ring-1 ring-white/25"
					onerror={() => markAvatarFailed(slide.id)}
				/>
			{:else}
				<span
					class="grid size-[34px] place-items-center rounded-full bg-white/16 text-[13px] font-semibold text-white ring-1 ring-white/25"
				>
					{authorInitial}
				</span>
			{/if}
		</a>

		<div class="min-w-0 flex-1">
			<a
				href={slide.artworkUrl}
				target="_blank"
				rel="noopener noreferrer"
				class="block truncate text-[13px] leading-[1.35] font-semibold text-white hover:underline"
			>
				{slide.title}
			</a>
			<a
				href={slide.authorUrl || slide.artworkUrl}
				target="_blank"
				rel="noopener noreferrer"
				class="block truncate text-[13px] leading-[1.35] text-white/75 hover:text-white"
			>
				{slide.author}
			</a>
		</div>

		<div class="flex shrink-0 items-center gap-0.5">
			<button
				type="button"
				class="grid size-7.5 cursor-pointer place-items-center rounded-lg text-white/80 transition-colors duration-150 hover:bg-white/14 hover:text-white"
				onclick={() => pixivBgStore.prev()}
				aria-label="Previous artwork"
			>
				<svg
					width="15"
					height="15"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<path d="m15 18-6-6 6-6"></path>
				</svg>
			</button>
			<button
				type="button"
				class="grid size-7.5 cursor-pointer place-items-center rounded-lg text-white/80 transition-colors duration-150 hover:bg-white/14 hover:text-white"
				onclick={() => pixivBgStore.togglePause()}
				aria-label={pixivBgStore.paused ? 'Resume rotation' : 'Pause rotation'}
			>
				{#if pixivBgStore.paused}
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<polygon points="6 4 20 12 6 20 6 4"></polygon>
					</svg>
				{:else}
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<rect x="6" y="4" width="4" height="16"></rect>
						<rect x="14" y="4" width="4" height="16"></rect>
					</svg>
				{/if}
			</button>
			<button
				type="button"
				class="grid size-7.5 cursor-pointer place-items-center rounded-lg text-white/80 transition-colors duration-150 hover:bg-white/14 hover:text-white"
				onclick={() => pixivBgStore.next()}
				aria-label="Next artwork"
			>
				<svg
					width="15"
					height="15"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				>
					<path d="m9 18 6-6-6-6"></path>
				</svg>
			</button>
		</div>

		<div
			class="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] bg-white/15"
			aria-hidden="true"
		>
			<div class="h-full bg-white/85" style:width={`${pixivBgStore.progress}%`}></div>
		</div>
	</aside>
{/if}
