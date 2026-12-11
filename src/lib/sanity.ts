// ============ SANITY CONNECTION ============
// Everything the website needs to talk to Sanity lives in this one file:
// 1. the client (the connection itself)
// 2. the types (what a project looks like)
// 3. the queries (what we ask Sanity for)
// 4. an image helper (turns Sanity images into URLs)

import { createClient } from '@sanity/client';
import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url';
import type { TypedObject } from 'astro-portabletext/types';

// ---------- 1. Client ----------
// These values are not secret: the dataset is public, so anyone can READ
// published content. Writing still requires logging in.
export const client = createClient({
	projectId: '0jwbqxtd',
	dataset: 'production',
	apiVersion: '2026-12-01', // locks the API behaviour to this date, so updates can't break us
	useCdn: false,            // always fetch fresh data (the site is built ahead of time anyway)
	perspective: 'published', // only published documents — drafts never reach the site
});

// ---------- 2. Types (= the schema's fields, seen from the website) ----------
export interface SanityImage {
	asset: { _ref: string };
	alt?: string;
	hotspot?: { x: number; y: number };
	crop?: { top: number; bottom: number; left: number; right: number };
}

export interface Project {
	_id: string;
	title: string;
	slug: string;            // flattened by the query: slug.current → slug
	category: string;
	year: number;
	summary: string;
	client?: string;
	role?: string;
	featured?: boolean;
	liveUrl?: string;
	image?: SanityImage;
	body?: TypedObject[];    // rich text ("Portable Text")
}

// ---------- 3. Queries (GROQ — the same language you used in Vision) ----------
// The {...} part picks the fields; "slug": slug.current renames/flattens one.
const projectFields = `
	_id,
	title,
	"slug": slug.current,
	category,
	year,
	summary,
	client,
	role,
	featured,
	liveUrl,
	image,
	body
`;

// Featured projects first, then newest first.
// coalesce(featured, false) = "use featured, or false if it was never set"
// (projects created before the Featured field existed have no value at all).
export async function getProjects(): Promise<Project[]> {
	return client.fetch(
		`*[_type == "project" && defined(slug.current)]
			| order(coalesce(featured, false) desc, year desc) { ${projectFields} }`,
	);
}

// ---------- 4. Images ----------
// Sanity stores the original image once; urlFor builds a URL for the exact
// size you need. Sanity resizes on the fly and respects the hotspot you set.
const builder = createImageUrlBuilder(client);

export function urlFor(source: SanityImageSource) {
	return builder.image(source).auto('format'); // auto('format') = serve modern formats like WebP/AVIF
}
