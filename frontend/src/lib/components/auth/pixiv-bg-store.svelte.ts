import { reducedMotion } from '#lib/components/appearance/appearance.svelte.ts';

export interface PixivBgItem {
	id: string;
	imageUrl: string;
	avatarUrl?: string | null;
	title: string;
	author: string;
	artworkUrl: string;
	authorUrl: string;
	creditTitle?: string;
	creditUrl?: string;
}

const DEFAULT_MANIFEST_URL = 'https://static.aryo.moe/pixiv-login-bg/manifest.json';
const RAW_MANIFEST_URL = (import.meta.env.VITE_LOGIN_BG_MANIFEST_URL as string | undefined)?.trim();
const MANIFEST_URL = RAW_MANIFEST_URL !== undefined ? RAW_MANIFEST_URL : DEFAULT_MANIFEST_URL;
const ENABLED = MANIFEST_URL !== '' && MANIFEST_URL.toLowerCase() !== 'disabled';

const SLIDE_INTERVAL_MS = 20_000;

function shuffle<T>(items: T[]): T[] {
	const arr = [...items];
	for (let i = arr.length - 1; i > 0; i -= 1) {
		const j = Math.floor(Math.random() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr;
}

function isValidItem(entry: unknown): entry is PixivBgItem {
	if (!entry || typeof entry !== 'object') return false;
	const item = entry as Record<string, unknown>;
	return (
		typeof item.id === 'string' && typeof item.imageUrl === 'string' && item.imageUrl.length > 0
	);
}

class PixivBgStore {
	readonly enabled = ENABLED;
	items = $state<PixivBgItem[]>([]);
	index = $state(0);
	ready = $state(false);
	failed = $state(false);
	paused = $state(false);
	progress = $state(0);

	private initPromise: Promise<void> | undefined;
	private holders = 0;
	private rafId: number | undefined;
	private lastTick = 0;
	private elapsedMs = 0;

	get current(): PixivBgItem | undefined {
		if (this.items.length === 0) return undefined;
		return this.items[this.index % this.items.length];
	}

	private preload(offset: number) {
		if (typeof Image === 'undefined' || this.items.length === 0) return;
		const next = this.items[(this.index + offset + this.items.length) % this.items.length];
		if (!next) return;
		const img = new Image();
		img.src = next.imageUrl;
		if (next.avatarUrl) {
			const avatar = new Image();
			avatar.src = next.avatarUrl;
		}
	}

	init(): Promise<void> {
		if (!this.enabled) {
			this.failed = true;
			return Promise.resolve();
		}
		if (this.initPromise) return this.initPromise;

		this.initPromise = (async () => {
			try {
				const res = await fetch(MANIFEST_URL, { cache: 'no-cache' });
				if (!res.ok) throw new Error(`manifest HTTP ${res.status}`);
				const data = (await res.json()) as unknown;
				const valid = Array.isArray(data) ? data.filter(isValidItem) : [];
				if (valid.length === 0) throw new Error('manifest empty');

				this.items = shuffle(valid);
				this.index = 0;
				this.elapsedMs = 0;
				this.progress = 0;
				this.ready = true;
				this.preload(1);
			} catch {
				this.failed = true;
				this.stopLoop();
			}
		})();

		return this.initPromise;
	}

	private startLoop() {
		if (
			this.rafId !== undefined ||
			!this.enabled ||
			this.failed ||
			typeof requestAnimationFrame === 'undefined'
		) {
			return;
		}
		this.lastTick = performance.now();
		const tick = (now: number) => {
			const delta = now - this.lastTick;
			this.lastTick = now;

			if (this.ready && !this.paused && this.items.length > 1 && !reducedMotion.current) {
				this.elapsedMs += delta;
				this.progress = Math.min(100, (this.elapsedMs / SLIDE_INTERVAL_MS) * 100);
				if (this.elapsedMs >= SLIDE_INTERVAL_MS) {
					this.step(1);
				}
			}

			if (this.holders > 0 && !this.failed) {
				this.rafId = requestAnimationFrame(tick);
			} else {
				this.rafId = undefined;
			}
		};
		this.rafId = requestAnimationFrame(tick);
	}

	private stopLoop() {
		if (this.rafId !== undefined) {
			cancelAnimationFrame(this.rafId);
			this.rafId = undefined;
		}
	}

	acquire() {
		this.holders += 1;
		void this.init();
		this.startLoop();
	}

	release() {
		this.holders = Math.max(0, this.holders - 1);
		if (this.holders === 0) {
			this.stopLoop();
		}
	}

	private step(delta: number) {
		if (this.items.length === 0) return;
		this.index = (this.index + delta + this.items.length) % this.items.length;
		this.elapsedMs = 0;
		this.progress = 0;
		this.preload(1);
	}

	next() {
		this.step(1);
	}

	prev() {
		this.step(-1);
	}

	togglePause() {
		this.paused = !this.paused;
		this.lastTick = performance.now();
	}
}

export const pixivBgStore = new PixivBgStore();
