// Boost make.fun's newest posts on X — entry program (Node 22, standard library only).
//
// The entry is the posts themselves: up to 4 posts of your own on X, all from
// one public account, each quoting or replying directly to a different one of
// make.fun's newest posts on x.com/makefunai, with make.fun or @makefunai and
// your make.fun play code in each post's own words. POSTS.json names them,
// and the house reads their reposts, quotes and likes from X.
//
// This program does two deterministic things, with no network, no clock and
// no files outside the repository:
//   1. Validates POSTS.json (an object {"posts": [...]} with 1-4 addresses,
//      each https://x.com/<handle>/status/<id> or twitter.com equivalent).
//   2. Copies POSTS.json to /output/POSTS.json, where the gate reads it, and
//      writes a small deterministic /output/report.json (post count only).
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const POST_URL = /^https:\/\/(x\.com|twitter\.com)\/[^/]+\/status\/[0-9]+$/;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

mkdirSync(OUTPUT_DIR, { recursive: true });

let raw: string;
try {
  raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
} catch (err) {
  fail(`POSTS.json could not be read from ${BOT_DIR}: ${(err as Error).message}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw as string);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

if (typeof parsed !== 'object' || parsed === null || !Array.isArray((parsed as { posts?: unknown }).posts)) {
  fail('POSTS.json must be an object with a "posts" array');
}
const posts = (parsed as { posts: unknown[] }).posts;
if (posts.length < 1 || posts.length > 4) {
  fail(`POSTS.json must name 1 to 4 posts, found ${posts.length}`);
}
for (const post of posts) {
  if (typeof post !== 'string' || !POST_URL.test(post)) {
    fail(`not a valid X post address: ${String(post)}`);
  }
}
if (new Set(posts).size !== posts.length) {
  fail('POSTS.json names the same post twice');
}

try {
  copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));
} catch (err) {
  fail(`POSTS.json could not be copied to ${OUTPUT_DIR}: ${(err as Error).message}`);
}

const report = {
  posts: posts.length,
  valid: true,
  addresses: posts.map((post) => (post as string).replace('twitter.com', 'x.com')),
};
writeFileSync(join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
