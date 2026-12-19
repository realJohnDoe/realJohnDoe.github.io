import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import adapter from '@sveltejs/adapter-static';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
	plugins: [
		// Blog posts in src/posts are plain Markdown, compiled to Svelte components by mdsvex.
		// It registers `.md` with SvelteKit itself; smart_punctuation keeps 0.x's curly quotes.
		mdsvex({ extensions: ['.md'], smart_punctuation: true }),
		sveltekit({
			preprocess: vitePreprocess(),

			// See https://svelte.dev/docs/kit/adapters for more information about adapters.
			adapter: adapter(),
			// Empty in production; PR previews are served under /pr-preview/pr-<N> (no trailing slash).
			paths: { base: (process.env.BASE_PATH ?? '') as '' | `/${string}` },
			appDir: 'app' // Required as the default is _app and GitHub Pages is incompatible with underscores
		}),
		tailwindcss()
	]
});
