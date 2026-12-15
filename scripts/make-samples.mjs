// Generates the sample images the docs and browser tests use: nothing is downloaded and nothing is a real photo.
//   node scripts/make-samples.mjs [output-dir]
// Writes <output-dir>/landscape.png (one image for the framer) and <output-dir>/series/frame-NN.png
// (a shifting view of one scene, with a target at a known spot, for Stabilize), then prints the marks.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const outDir = process.argv[2] ?? 'samples';
const FRAMES = 8;
const VIEW = { width: 640, height: 480 };
const SCENE = { width: 1000, height: 800 };
const TARGET = { x: 500, y: 400 };

function random(seed) {
	let a = seed;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function canvas(width, height, fill) {
	const pixels = new Uint8Array(width * height * 3);
	for (let i = 0; i < pixels.length; i += 3) pixels.set(fill(i / 3 % width, Math.floor(i / 3 / width)), i);
	return { width, height, pixels };
}

function disc(image, cx, cy, radius, color) {
	for (let y = Math.max(0, Math.floor(cy - radius)); y <= Math.min(image.height - 1, Math.ceil(cy + radius)); y++) {
		const half = Math.floor(Math.sqrt(radius * radius - (y - cy) ** 2));
		for (let x = Math.max(0, cx - half); x <= Math.min(image.width - 1, cx + half); x++) {
			image.pixels.set(color, (y * image.width + x) * 3);
		}
	}
}

function box(image, x, y, width, height, color) {
	for (let row = Math.max(0, y); row < Math.min(image.height, y + height); row++) {
		for (let col = Math.max(0, x); col < Math.min(image.width, x + width); col++) {
			image.pixels.set(color, (row * image.width + col) * 3);
		}
	}
}

function crop(image, left, top, width, height) {
	const out = new Uint8Array(width * height * 3);
	for (let row = 0; row < height; row++) {
		const start = ((top + row) * image.width + left) * 3;
		out.set(image.pixels.subarray(start, start + width * 3), row * width * 3);
	}
	return { width, height, pixels: out };
}

function chunk(type, data) {
	const body = Buffer.concat([Buffer.from(type), data]);
	const length = Buffer.alloc(4);
	length.writeUInt32BE(data.length);
	const check = Buffer.alloc(4);
	check.writeUInt32BE(crc32(body));
	return Buffer.concat([length, body, check]);
}

function png({ width, height, pixels }) {
	const header = Buffer.alloc(13);
	header.writeUInt32BE(width, 0);
	header.writeUInt32BE(height, 4);
	header.set([8, 2, 0, 0, 0], 8);
	const rows = Buffer.alloc((width * 3 + 1) * height);
	for (let y = 0; y < height; y++) {
		rows.set(pixels.subarray(y * width * 3, (y + 1) * width * 3), y * (width * 3 + 1) + 1);
	}
	return Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk('IHDR', header),
		chunk('IDAT', deflateSync(rows)),
		chunk('IEND', Buffer.alloc(0))
	]);
}

function scene() {
	const next = random(7);
	const image = canvas(SCENE.width, SCENE.height, () => [90, 100, 110]);
	for (let i = 0; i < 900; i++) {
		const color = [next() * 255, next() * 255, next() * 255];
		const size = 4 + next() * 34;
		const x = next() * SCENE.width;
		const y = next() * SCENE.height;
		if (next() < 0.5) disc(image, Math.floor(x), Math.floor(y), size / 2, color);
		else box(image, Math.floor(x), Math.floor(y), Math.floor(size), Math.floor(size * (0.5 + next())), color);
	}
	for (const [radius, color] of [[44, [220, 30, 30]], [32, [250, 250, 250]], [20, [30, 60, 220]], [8, [250, 220, 30]]]) {
		disc(image, TARGET.x, TARGET.y, radius, color);
	}
	return image;
}

function landscape() {
	const width = 1200;
	const height = 800;
	const image = canvas(width, height, (_, y) => [80 + (y / height) * 120, 130 + (y / height) * 90, 230 - (y / height) * 40]);
	disc(image, 880, 190, 70, [255, 240, 170]);
	for (const [cx, cy, radius, color] of [
		[250, 900, 520, [60, 90, 70]],
		[800, 980, 600, [40, 70, 55]],
		[1150, 880, 400, [30, 55, 45]]
	]) {
		disc(image, cx, cy, radius, color);
	}
	return image;
}

mkdirSync(join(outDir, 'series'), { recursive: true });
writeFileSync(join(outDir, 'landscape.png'), png(landscape()));

const world = scene();
const marks = [];
for (let frame = 0; frame < FRAMES; frame++) {
	const left = 60 + frame * 14;
	const top = 80 + frame * 9 - (frame % 2) * 6;
	const name = `frame-${String(frame + 1).padStart(2, '0')}.png`;
	writeFileSync(join(outDir, 'series', name), png(crop(world, left, top, VIEW.width, VIEW.height)));
	marks.push(`${name}  target at ${TARGET.x - left},${TARGET.y - top}`);
}
console.log(marks.join('\n'));
