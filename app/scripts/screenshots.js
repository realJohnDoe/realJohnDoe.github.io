/**
 * Retakes the project card screenshots in `src/lib/images/` from the live sites.
 *
 *   npm run screenshots                       # all of them
 *   npm run screenshots -- tracemap time      # only some (names in `shots` below)
 *
 * Needs Chromium once: `npx playwright install chromium`, and access to i.ytimg.com for the Kenpo
 * video. Every project with a dark theme is shot
 * in it. Look at the result before committing: a restyled site may need its steps here updated,
 * and git-grow and the Workshop board show live data, so they change on every run.
 */
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const images = new URL('../src/lib/images/', import.meta.url);
const pages = 'https://realjohndoe.github.io';
const meridian = 'https://meridian.realjohndoe.workers.dev';
// Claude Code cloud sessions: a preinstalled Chromium, and HTTPS only through a proxy.
const preinstalled = '/opt/pw-browsers/chromium';
const proxy = process.env.HTTPS_PROXY;
const browser = await chromium.launch({
	executablePath: existsSync(preinstalled) ? preinstalled : undefined,
	proxy: proxy ? { server: proxy } : undefined
});

/**
 * @param {string} url
 * @param {number} width
 * @param {number} height
 * @param {import('playwright').BrowserContextOptions & { time?: string }} [options]
 */
async function open(url, width, height, { time, ...options } = {}) {
	const page = await browser.newPage({
		viewport: { width, height },
		colorScheme: 'dark',
		locale: 'en-US',
		timezoneId: 'UTC',
		...options
	});
	if (time) await page.clock.install({ time: new Date(time) });
	await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 });
	await page.waitForTimeout(2500);
	return page;
}

/** @param {import('playwright').Page} page */
const settle = (page) => page.waitForTimeout(1500);

/** @param {Buffer} png */
const dataUrl = (png) => `data:image/png;base64,${png.toString('base64')}`;

/**
 * Lays out `body` on a canvas of the given size and saves it as `<name>.jpg`.
 * @param {string} name
 * @param {number} width
 * @param {number} height
 * @param {string} body
 */
async function compose(name, width, height, body) {
	const page = await browser.newPage({ viewport: { width, height } });
	await page.setContent(`<style>body{margin:0;overflow:hidden}img{display:block}</style>${body}`);
	await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
	await writeFile(
		new URL(`${name}.jpg`, images),
		await page.screenshot({ type: 'jpeg', quality: 90 })
	);
	await page.close();
}

/**
 * Saves a screenshot of the page, scaled to `width` × `height`.
 * @param {string} name
 * @param {import('playwright').Page} page
 */
async function save(name, page, width = 1200, height = 800) {
	const png = await page.screenshot();
	await compose(
		name,
		width,
		height,
		`<img src="${dataUrl(png)}" width="${width}" height="${height}">`
	);
}

/**
 * Saves a screenshot as a window with a shadow on a grey surround.
 * @param {string} name
 * @param {Buffer} png
 * @param {string} [overlay] HTML placed inside the window, in the window's coordinates.
 */
async function saveFramed(name, png, overlay = '') {
	await compose(
		name,
		1200,
		800,
		`<div style="width:1200px;height:800px;background:#29292e">
			<div style="position:absolute;left:55px;top:40px;width:1090px;height:720px;overflow:hidden;box-shadow:0 2px 30px #0008">
				<img src="${dataUrl(png)}" width="1090" height="720">${overlay}
			</div>
		</div>`
	);
}

/** @type {Record<string, () => Promise<void>>} */
const shots = {
	async meridian() {
		// A fixed date, so that the tutorial's demo data looks the same on every run.
		const page = await open(meridian, 390, 844, {
			deviceScaleFactor: 2,
			isMobile: true,
			hasTouch: true,
			time: '2026-09-22T08:00:00Z'
		});
		await page.getByText('Skip', { exact: true }).click(); // the welcome tour
		await settle(page);
		await save('meridian-agenda', page, 780, 1688);

		await page.getByRole('button', { name: 'Welcome to Meridian' }).first().click();
		await settle(page);
		await save('meridian-entry', page, 780, 1688);

		await page.goBack();
		await settle(page);
		await page.getByRole('button', { name: 'Menu' }).click();
		await page.getByRole('dialog').getByText('Month', { exact: true }).click();
		await settle(page);
		await save('meridian-calendar', page, 780, 1688);
	},

	async kenpo() {
		const url = `${pages}/kenpo-notes/1-techniques/delayed-sword-%E2%8F%B0%E2%9A%94%EF%B8%8F`;
		const page = await open(url, 790, 522, { deviceScaleFactor: 1090 / 790 });
		// The embedded player doesn't render reliably in headless Chromium, so draw the video's
		// current thumbnail and a play button over it.
		const player = page.locator('iframe').first();
		const video = (await player.getAttribute('src'))?.match(/embed\/([\w-]+)/)?.[1];
		const box = await player.boundingBox();
		if (!video || !box) throw new Error('no YouTube video on the page');
		const [x, y, width, height] = [box.x, box.y, box.width, box.height].map(
			(value) => (value * 1090) / 790
		);
		const overlay = `<div style="position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px">
			<img src="https://i.ytimg.com/vi/${video}/hqdefault.jpg" style="width:100%;height:100%;object-fit:cover">
			<svg viewBox="0 0 68 48" width="94" style="position:absolute;left:50%;top:50%;translate:-50% -50%">
				<rect width="68" height="48" rx="12" fill="#f00" /><path d="M27 14v20l18-10z" fill="#fff" />
			</svg>
		</div>`;
		await saveFramed('kenpo-notes', await page.screenshot(), overlay);
	},

	async tracemap() {
		// Wider than the card, so that the header and controls fit along with the tree.
		const page = await open(`${pages}/tracemap/`, 1500, 1000);
		await page.getByText('Dark theme', { exact: true }).click(); // the tree has its own setting
		await settle(page);
		await save('tracemap', page);
	},

	async structra() {
		const page = await open(`${pages}/structra/`, 750, 500, { deviceScaleFactor: 1.6 });
		await page.getByText('src/flask/').first().click();
		await settle(page);
		await save('structra', page);
	},

	async gitgrow() {
		const page = await open(`${pages}/git-grow/`, 1200, 800);
		// The history plays on load; wait for its last commit.
		await page.getByText(/Commit (\d+) \/ \1\b/).waitFor({ timeout: 240_000 });
		await page.waitForTimeout(3000);
		await save('git-grow', page);
	},

	async workshop() {
		const page = await open(`${pages}/joes-workshop/`, 1200, 800);
		await save('workshop-board', page);
	},

	async rentenluecke() {
		const page = await open(`${pages}/rentenluecke/`, 1280, 853, { deviceScaleFactor: 1.25 });
		await page.getByText('Heutige Kaufkraft', { exact: true }).click();
		await settle(page);
		await save('rentenluecke', page, 1600, 1066);
	},

	async scale() {
		const page = await open(`${pages}/scale-of-economy/`, 1200, 800);
		await save('scale-of-economy', page);
	},

	async time() {
		const page = await open(`${pages}/time-lines/`, 1440, 951);
		await saveFramed('time-lines-edited', await page.screenshot());
	}
};

const names = process.argv.slice(2);
const unknown = names.filter((name) => !Object.hasOwn(shots, name));
if (unknown.length) {
	console.error(`Unknown: ${unknown.join(', ')}. Choose from: ${Object.keys(shots).join(', ')}`);
	process.exitCode = 1;
} else {
	for (const name of names.length ? names : Object.keys(shots)) {
		try {
			await shots[name]();
			console.log(`${name}: saved`);
		} catch (error) {
			console.error(`${name}: ${error instanceof Error ? error.message : error}`);
			process.exitCode = 1;
		}
	}
}
await browser.close();
console.log(`Images are in ${fileURLToPath(images)}`);
