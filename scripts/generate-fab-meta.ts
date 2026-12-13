// 从每个 Fab 商品的 listing 链接读取商店元信息（类型 / 评分 / 最近更新 / 主图），
// 结果写入 src/constants/fab-meta.json，供 /fabs/ 页面在构建时消费。
// 链接取自 markdown frontmatter 的 link 列表，形如：
//   - label: "Fab 商店"
//     value: "https://www.fab.com/listings/<uuid>"

import fs from "node:fs/promises";
import path from "node:path";
import { glob } from "glob";
import matter from "gray-matter";
import sharp from "sharp";

const CONTENT_DIR = "src/content/fabs";
const CONTENT_GLOB = `${CONTENT_DIR}/*.{md,mdx}`;
const OUTPUT_FILE = "src/constants/fab-meta.json";
const FAB_LISTING_PATTERN =
	/^https?:\/\/www\.fab\.com\/listings\/([0-9a-f-]{36})/i;
const COVER_WIDTH = 1600;
const COVER_QUALITY = 82;
const REQUEST_TIMEOUT = 20_000;
const USER_AGENT =
	"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36";
const FORCE_COVERS = process.argv.includes("--force-covers");

const PRODUCT_TYPE_LABELS: Record<string, string> = {
	"tool-and-plugin": "工具与插件",
	"game-template": "游戏模板",
	"asset-pack": "资产包",
	audio: "音频",
	"3d-model": "3D 模型",
	character: "角色",
	environment: "环境",
	vfx: "特效",
};

interface FabMetaEntry {
	/** 展示用类型，例如「工具与插件 · 引擎工具」 */
	type: string;
	rating: number;
	ratingCount: number;
	/** 最近更新时间，YYYY-MM-DD（Asia/Shanghai） */
	updated: string;
	/** 封面文件名，相对于 src/content/fabs/ */
	cover: string;
}

type FabMetaCache = Record<string, FabMetaEntry>;

interface FabListingImage {
	width?: number;
	height?: number;
	url?: string;
}

interface FabListing {
	title?: string;
	productType?: string;
	category?: { name?: string };
	averageRating?: number;
	ratings?: { total?: number };
	publishedAt?: string;
	thumbnails?: { images?: FabListingImage[] }[];
}

async function readCache(): Promise<FabMetaCache> {
	try {
		return JSON.parse(await fs.readFile(OUTPUT_FILE, "utf-8"));
	} catch {
		return {};
	}
}

/** ISO 时间 → Asia/Shanghai 的 YYYY-MM-DD */
function shanghaiDate(iso?: string): string {
	if (!iso) return "";
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	return new Intl.DateTimeFormat("sv-SE", {
		timeZone: "Asia/Shanghai",
	}).format(date);
}

function typeLabel(listing: FabListing): string {
	const productType = listing.productType
		? (PRODUCT_TYPE_LABELS[listing.productType] ?? listing.productType)
		: "";
	const category = listing.category?.name ?? "";
	return [productType, category].filter(Boolean).join(" · ");
}

/** 找出 listing 里最大的一张图 */
function pickCoverUrl(listing: FabListing): string {
	const images = (listing.thumbnails ?? []).flatMap(
		(thumbnail) => thumbnail.images ?? [],
	);
	let best: FabListingImage | undefined;
	for (const image of images) {
		if (!image.url) continue;
		const area = (image.width ?? 0) * (image.height ?? 0);
		if (!best || area > (best.width ?? 0) * (best.height ?? 0)) best = image;
	}
	return best?.url ?? "";
}

async function fetchListing(uid: string): Promise<FabListing> {
	const res = await fetch(`https://www.fab.com/i/listings/${uid}`, {
		headers: {
			Accept: "application/json",
			"Accept-Language": "zh-CN,zh;q=0.9",
			"User-Agent": USER_AGENT,
		},
		signal: AbortSignal.timeout(REQUEST_TIMEOUT),
	});
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
	return (await res.json()) as FabListing;
}

async function ensureCover(
	slug: string,
	coverUrl: string,
): Promise<string | null> {
	if (!coverUrl) return null;
	const fileName = `${slug}-cover.webp`;
	const target = path.join(CONTENT_DIR, fileName);

	if (!FORCE_COVERS) {
		try {
			await fs.access(target);
			console.log(`  封面已存在，跳过下载：${fileName}`);
			return fileName;
		} catch {
			// 不存在，继续下载
		}
	}

	const res = await fetch(coverUrl, {
		headers: { "User-Agent": USER_AGENT },
		signal: AbortSignal.timeout(REQUEST_TIMEOUT),
	});
	if (!res.ok) throw new Error(`封面下载失败 HTTP ${res.status}`);
	const buffer = Buffer.from(await res.arrayBuffer());
	await sharp(buffer)
		.resize({ width: COVER_WIDTH, withoutEnlargement: true })
		.webp({ quality: COVER_QUALITY })
		.toFile(target);
	console.log(`  封面已更新：${fileName}`);
	return fileName;
}

async function main(): Promise<void> {
	const cache = await readCache();
	const files = await glob(CONTENT_GLOB);

	if (files.length === 0) {
		console.log("[fab-meta] 没有找到 Fab 商品内容，跳过。");
		return;
	}

	let updated = 0;
	let skipped = 0;

	for (const file of files) {
		const raw = await fs.readFile(file, "utf-8");
		const { data } = matter(raw);
		const slug =
			(typeof data.slug === "string" && data.slug.trim()) ||
			path.basename(file).replace(/\.(md|mdx)$/i, "");

		const links = Array.isArray(data.link) ? data.link : [];
		const listingUrl = links
			.map((item: { value?: unknown }) => String(item?.value ?? ""))
			.find((value: string) => FAB_LISTING_PATTERN.test(value));
		const uid = listingUrl?.match(FAB_LISTING_PATTERN)?.[1];

		if (!uid) {
			console.log(`[fab-meta] ${slug}：未找到 Fab listing 链接，跳过。`);
			skipped += 1;
			continue;
		}

		try {
			const listing = await fetchListing(uid);
			const previous = cache[slug];
			const cover =
				(await ensureCover(slug, pickCoverUrl(listing)).catch((error) => {
					console.warn(`  封面处理失败：${error.message}`);
					return null;
				})) ??
				previous?.cover ??
				"";

			cache[slug] = {
				type: typeLabel(listing) || previous?.type || "",
				rating: listing.averageRating ?? previous?.rating ?? 0,
				ratingCount: listing.ratings?.total ?? previous?.ratingCount ?? 0,
				updated: shanghaiDate(listing.publishedAt) || previous?.updated || "",
				cover,
			};
			updated += 1;
			console.log(
				`[fab-meta] ${slug}：${cache[slug].type} · ${cache[slug].rating}（${cache[slug].ratingCount}）· ${cache[slug].updated}`,
			);
		} catch (error) {
			console.warn(
				`[fab-meta] ${slug}：读取 listing 失败（${(error as Error).message}），保留旧数据。`,
			);
			skipped += 1;
		}
	}

	await fs.mkdir(path.dirname(OUTPUT_FILE), { recursive: true });
	await fs.writeFile(
		OUTPUT_FILE,
		`${JSON.stringify(cache, null, "\t")}\n`,
		"utf-8",
	);
	console.log(
		`[fab-meta] 完成：${updated} 条更新，${skipped} 条跳过，输出 ${OUTPUT_FILE}`,
	);
}

await main();
