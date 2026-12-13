#!/usr/bin/env node
/**
 * 开发期自动封面
 *
 * 扫描 src/content/posts 下的文章：
 * - image 为空、或指向的本地文件不存在 → 下载一张 Steam 官方商店截图到
 *   public/assets/images/covers/<文章目录>/<文件名>.jpg（与文章目录结构一致），
 *   并回写 frontmatter 的 image 字段
 * - image 为 "api"（运行时随机图）、外链 URL、或本地文件已存在 → 跳过
 *
 * 由 `pnpm dev` 在启动 Astro 前调用，失败不影响 dev 启动。
 * 跳过本次执行：SKIP_AUTO_COVER=1 pnpm dev
 */
import fs from "node:fs";
import path from "node:path";

const POSTS_DIR = "src/content/posts";
const COVER_DIR = "public/assets/images/covers";
const COVER_URL_PREFIX = "/assets/images/covers";

/**
 * 候选游戏：每年 TGA 获奖作品，优先级为「年度游戏 → 最佳动作 → 最佳艺术指导」
 * 上不了 Steam 的年份顺延到下一优先级
 */
const GAMES = [
	// 2015 年度游戏
	{ year: 2015, appId: "292030", name: "巫师3：狂猎" },
	// 2016 年度游戏 Overwatch 原版未上 Steam，回退最佳动作
	{ year: 2016, appId: "379720", name: "DOOM" },
	// 2017 年度游戏塞尔达传说 旷野之息未上 Steam，回退最佳动作
	{ year: 2017, appId: "612880", name: "德军总部2：新巨像" },
	// 2018 年度游戏
	{ year: 2018, appId: "1593500", name: "战神" },
	// 2019 年度游戏
	{ year: 2019, appId: "814380", name: "只狼：影逝二度" },
	// 2020 年度游戏最后生还者2 未上 Steam，回退最佳动作
	{ year: 2020, appId: "1145360", name: "Hades" },
	// 2021 年度游戏
	{ year: 2021, appId: "1426210", name: "双人成行" },
	// 2022 年度游戏
	{ year: 2022, appId: "1245620", name: "艾尔登法环" },
	// 2023 年度游戏
	{ year: 2023, appId: "1086940", name: "博德之门3" },
	// 2024 年度游戏 Astro Bot 未上 Steam，回退最佳动作
	{ year: 2024, appId: "2358720", name: "黑神话：悟空" },
	// 2025 年度游戏
	{ year: 2025, appId: "1903340", name: "光与影：33号远征队" },
	// 2026 年度游戏 GTA6 未上 Steam，回退最佳动作
	{ year: 2026, appId: "4115450", name: "影之刃零" },
];

const SHOTS_PER_GAME = 3;
const FETCH_TIMEOUT_MS = 30_000;
const DOWNLOAD_TIMEOUT_MS = 60_000;
const DOWNLOAD_GAP_MS = 300;

const LOG_PREFIX = "[cover]";

if (process.env.SKIP_AUTO_COVER === "1") {
	console.log(`${LOG_PREFIX} SKIP_AUTO_COVER=1，跳过`);
	process.exit(0);
}

function log(message) {
	console.log(`${LOG_PREFIX} ${message}`);
}

function warn(message) {
	console.warn(`${LOG_PREFIX} ${message}`);
}

function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function walk(dir) {
	const files = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			files.push(...walk(full));
		} else if (entry.name.endsWith(".md")) {
			files.push(full);
		}
	}
	return files;
}

function parseFrontmatter(md) {
	const match = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
	if (!match) return null;
	return { body: match[1].replace(/\r\n/g, "\n"), length: match[0].length };
}

function readImage(md) {
	const fm = parseFrontmatter(md);
	if (!fm) return "";
	const match = fm.body.match(/^image:[ \t]*(.*)$/m);
	if (!match) return "";
	return match[1].trim().replace(/^["']|["']$/g, "");
}

function setImage(md, value) {
	const fm = parseFrontmatter(md);
	if (!fm) return md;
	const eol = md.startsWith("---\r\n") ? "\r\n" : "\n";
	const line = `image: "${value}"`;
	let body = fm.body;
	if (/^image:.*$/m.test(body)) {
		body = body.replace(/^image:.*$/m, line);
	} else if (/^description:.*$/m.test(body)) {
		body = body.replace(/^(description:.*)$/m, `$1\n${line}`);
	} else {
		body = body.replace(/^(title:.*)$/m, `$1\n${line}`);
	}
	const frontmatter = `---${eol}${body.replace(/\n/g, eol)}${eol}---`;
	return frontmatter + md.slice(fm.length);
}

/** frontmatter 里的 image 值 → 磁盘路径；外链返回 null */
function toDiskPath(value) {
	if (!value || /^https?:\/\//i.test(value)) return null;
	return value.startsWith("/")
		? path.join("public", value.slice(1))
		: path.join("src", value);
}

function slugFor(file) {
	return path
		.relative(POSTS_DIR, file)
		.replace(/\\/g, "/")
		.replace(/\.md$/, "");
}

function countCovers(dir) {
	if (!fs.existsSync(dir)) return 0;
	let total = 0;
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			total += countCovers(full);
		} else if (entry.name.endsWith(".jpg")) {
			total += 1;
		}
	}
	return total;
}

async function fetchScreenshots(appId) {
	try {
		const res = await fetch(
			`https://store.steampowered.com/api/appdetails?appids=${appId}&l=schinese`,
			{ signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) },
		);
		if (!res.ok) return [];
		const json = await res.json();
		const data = json?.[appId]?.data;
		if (!data?.screenshots) return [];
		return data.screenshots
			.slice(0, SHOTS_PER_GAME)
			.map((shot) => shot.path_full)
			.filter(Boolean);
	} catch {
		return [];
	}
}

async function download(url, dest) {
	const candidates = [url];
	if (url.includes("shared.akamai.steamstatic.com")) {
		candidates.push(
			url.replace(
				"shared.akamai.steamstatic.com",
				"shared.fastly.steamstatic.com",
			),
		);
	}
	for (const candidate of candidates) {
		try {
			const res = await fetch(candidate, {
				signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
				headers: { "User-Agent": "Mozilla/5.0" },
			});
			if (!res.ok) continue;
			const buffer = Buffer.from(await res.arrayBuffer());
			if (buffer.length < 4096) continue;
			fs.writeFileSync(dest, buffer);
			return true;
		} catch {
			/* 换下一个地址 */
		}
	}
	return false;
}

async function main() {
	if (!fs.existsSync(POSTS_DIR)) {
		warn(`找不到 ${POSTS_DIR}，跳过`);
		return;
	}
	fs.mkdirSync(COVER_DIR, { recursive: true });

	const pending = [];
	for (const file of walk(POSTS_DIR).sort()) {
		const md = fs.readFileSync(file, "utf8");
		const image = readImage(md);
		if (image === "api") continue;
		if (image && /^https?:\/\//i.test(image)) continue;
		const diskPath = toDiskPath(image);
		if (diskPath && fs.existsSync(diskPath)) continue;
		pending.push({ file, md, image, slug: slugFor(file) });
	}

	if (pending.length === 0) {
		log("所有文章封面齐全，无需下载");
		return;
	}

	const pool = [];
	for (const game of GAMES) {
		const shots = await fetchScreenshots(game.appId);
		if (shots.length === 0) {
			warn(`拿不到 ${game.name} 的截图，已跳过该游戏`);
			continue;
		}
		for (const url of shots) pool.push({ url, game: `${game.year} ${game.name}` });
	}

	if (pool.length === 0) {
		warn("没有可用的截图源，本次不下载");
		return;
	}

	const existing = countCovers(COVER_DIR);
	let cursor = existing % pool.length;
	let downloaded = 0;
	let linked = 0;

	for (const post of pending) {
		const diskPath = path.join(COVER_DIR, ...`${post.slug}.jpg`.split("/"));
		const fileName = path.basename(diskPath);
		const url = `${COVER_URL_PREFIX}/${post.slug}.jpg`;

		if (!fs.existsSync(diskPath)) {
			const pick = pool[cursor % pool.length];
			cursor += 1;
			fs.mkdirSync(path.dirname(diskPath), { recursive: true });
			const ok = await download(pick.url, diskPath);
			if (!ok) {
				warn(`下载失败：${fileName}`);
				continue;
			}
			downloaded += 1;
			log(`下载 ${fileName} ← ${pick.game}`);
			await sleep(DOWNLOAD_GAP_MS);
		} else {
			linked += 1;
		}

		const updated = setImage(post.md, url);
		if (updated !== post.md) {
			fs.writeFileSync(post.file, updated);
		}
	}

	log(`完成：下载 ${downloaded} 张，复用 ${linked} 张，共处理 ${pending.length} 篇`);
}

main().catch((error) => {
	warn(`执行出错，已忽略：${error?.message ?? error}`);
});
