import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE_PUBLICATIONS, PROFILE_DATA } from '../src/data/homepageData.js';
import { CITATION_METADATA } from '../src/data/citationMetadata.js';
import { REVIEWER_JOURNAL_METRICS, REVIEWER_METRICS_CHECKED_ON } from '../src/data/reviewerJournalMetrics.js';
import { generateBibtex, generateIeeeCitation } from '../src/utils/citations.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const checks = [];
const fail = (message) => failures.push(message);
const pass = (message) => checks.push(message);

const duplicateValues = (values) => {
  const seen = new Set();
  return values.filter((value) => {
    const key = String(value || '').trim().toLowerCase();
    if (!key || seen.has(key)) return Boolean(key);
    seen.add(key);
    return false;
  });
};

for (const field of ['id', 'title']) {
  const duplicates = duplicateValues(BASE_PUBLICATIONS.map((publication) => publication[field]));
  if (duplicates.length) fail(`Duplicate publication ${field}: ${duplicates.join(', ')}`);
  else pass(`Publication ${field}s are unique.`);
}

for (const publication of BASE_PUBLICATIONS) {
  for (const field of ['id', 'year', 'title', 'authors', 'venue', 'venue_short', 'type']) {
    if (!publication[field]) fail(`${publication.id || publication.title || 'Unknown publication'} is missing ${field}.`);
  }
  for (const href of Object.values(publication.links || {})) {
    if (!String(href).startsWith('/')) continue;
    const [pathname, anchor] = String(href).split('#');
    const filePath = path.join(root, 'public', pathname, pathname.endsWith('/') ? 'index.html' : '');
    if (!fs.existsSync(filePath)) fail(`${publication.id}: local asset does not exist: ${href}`);
    else if (anchor && !fs.readFileSync(filePath, 'utf8').includes(`id="${anchor}"`)) {
      fail(`${publication.id}: missing section: ${href}`);
    }
  }
}
pass(`${BASE_PUBLICATIONS.length} publications include the required metadata and local assets.`);

const publicationIds = new Set(BASE_PUBLICATIONS.map((publication) => publication.id));
const citationIds = Object.keys(CITATION_METADATA);
for (const id of citationIds) {
  if (!publicationIds.has(id)) fail(`Citation metadata references an unknown publication: ${id}`);
}
for (const publication of BASE_PUBLICATIONS) {
  if (!CITATION_METADATA[publication.id]) fail(`${publication.id} is missing formal citation metadata.`);
  const ieee = generateIeeeCitation(publication);
  const bibtex = generateBibtex(publication);
  if (!ieee || /undefined|null/.test(ieee)) fail(`${publication.id} generated an invalid IEEE reference.`);
  if (!/^@(article|inproceedings|phdthesis|mastersthesis|misc)\{/.test(bibtex) || /undefined|null/.test(bibtex)) {
    fail(`${publication.id} generated invalid BibTeX.`);
  }
  if (publication.type === 'Preprint' && !bibtex.startsWith('@misc{')) fail(`${publication.id} must be cited as a preprint.`);
  if (publication.type === 'Journal' && !/journal = \{/.test(bibtex)) fail(`${publication.id} BibTeX is missing journal metadata.`);
  if (publication.type === 'Conference' && !/booktitle = \{/.test(bibtex)) fail(`${publication.id} BibTeX is missing proceedings metadata.`);
  if (publication.type === 'Thesis' && !/school = \{/.test(bibtex)) fail(`${publication.id} BibTeX is missing school metadata.`);
}
pass(`${BASE_PUBLICATIONS.length} IEEE references and BibTeX entries render from formal citation metadata.`);

const mobihoc = BASE_PUBLICATIONS.find((publication) => publication.id === 'c2');
if (mobihoc?.links?.poster !== '/papers/mobihoc_poster.pdf') fail('MobiHoc poster is not linked from publication c2.');
else pass('MobiHoc poster is linked and covered by the local asset audit.');

const en = PROFILE_DATA.en;
if (Object.keys(PROFILE_DATA).join('|') !== 'en') {
  fail(`The site is English-only, but PROFILE_DATA has: ${Object.keys(PROFILE_DATA).join(', ')}.`);
}
const untranslatedHonors = en.awards.filter((award) => !award.title_zh && !/^IEEE\b/.test(award.title));
if (untranslatedHonors.length) {
  fail(`Honors missing a Chinese name (title_zh): ${untranslatedHonors.map((award) => award.title).join('; ')}`);
} else {
  pass(`${en.awards.length} honors: every non-IEEE honor carries its Chinese name.`);
}

const submitted = en.submitted || [];
const badSubmitted = submitted.filter((item) => !item.title || !item.authors || !item.venue || !item.year);
if (badSubmitted.length) fail(`Submitted papers missing title/authors/venue/year: ${badSubmitted.length}`);
else if (submitted.some((item) => /INFOCOM|double-blind/i.test(`${item.venue} ${item.venue_short || ''}`))) fail('A double-blind conference submission is listed publicly.');
else pass(`${submitted.length} journal articles under review are listed (no double-blind submissions).`);

const selectedIds = en.selectedPublications || [];
const missingSelected = selectedIds.filter((id) => !publicationIds.has(id));
if (!selectedIds.length) fail('Homepage has no selected publications.');
else if (missingSelected.length) fail(`Selected publications not found: ${missingSelected.join(', ')}`);
else if (new Set(selectedIds).size !== selectedIds.length) fail('Selected publications contain duplicates.');
else pass(`${selectedIds.length} selected publications resolve to publication entries.`);

if (!/^\d{4}-\d{2}-\d{2}$/.test(REVIEWER_METRICS_CHECKED_ON)) {
  fail('Reviewer journal metrics need a verification date.');
}
for (const [journal, metric] of Object.entries(REVIEWER_JOURNAL_METRICS)) {
  const checkedOn = metric.checkedOn || REVIEWER_METRICS_CHECKED_ON;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checkedOn)) fail(`Invalid JIF verification date: ${journal}`);
  for (const [language, profile] of Object.entries(PROFILE_DATA)) {
    if (!profile.service.reviewer.includes(journal)) fail(`${language}: journal metric has no matching reviewer entry: ${journal}`);
  }
  if (/Conference|Symposium|Workshop/i.test(journal)) fail(`Conference must not receive an impact factor: ${journal}`);
  if (metric.value !== null && (!Number.isFinite(metric.value) || metric.value <= 0)) {
    fail(`Invalid journal impact factor: ${journal}`);
  }
  if (metric.value === null && !metric.note) fail(`Unverified JIF requires a reason: ${journal}`);
  if (metric.year !== null && (!Number.isInteger(metric.year) || metric.year >= Number(checkedOn.slice(0, 4)))) {
    fail(`Invalid JIF metric year: ${journal}`);
  }
  if (!/^https:\/\//.test(metric.source) || !metric.sourceLabel) fail(`Journal metric is missing its source: ${journal}`);
}
pass(`${Object.values(REVIEWER_JOURNAL_METRICS).filter(metric => Number.isFinite(metric.value)).length} reviewer JIFs have sources and matching reviewer venues; unverified values remain unset.`);

const publicationAnchors = new Set(BASE_PUBLICATIONS.map((publication) => `#pub-${publication.id}`));
for (const [language, profile] of Object.entries(PROFILE_DATA)) {
  for (const item of profile.news) {
    if (String(item.link || '').startsWith('#pub-') && !publicationAnchors.has(item.link)) {
      fail(`${language} news links to a missing publication: ${item.link}`);
    }
    const tags = [...String(item.content || '').matchAll(/<\/?([a-z0-9]+)(?:\s+[^>]*)?>/gi)];
    for (const [, tag] of tags) {
      if (!['strong', 'span'].includes(tag.toLowerCase())) fail(`${language} news contains unsupported HTML tag <${tag}>.`);
    }
  }
  if (profile.mentoring.groups?.length && profile.mentoring.students?.length) {
    fail(`${language} mentoring duplicates grouped students in a flat students array.`);
  }
}
pass('Internal publication news links and news markup are valid.');

const greaterChinaFiles = [
  'src/App.jsx',
  'scripts/sync-homepage-data.mjs',
  'workers/pages-api/_worker.js',
  'workers/visitor-stats-worker.js',
];
for (const relativePath of greaterChinaFiles) {
  const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
  for (const code of ['HK', 'TW', 'MO']) {
    if (!new RegExp(`\\b${code}\\s*:`).test(source)) fail(`${relativePath} is missing the ${code} -> CN visitor override.`);
  }
}
pass('Hong Kong, Taiwan, and Macao are normalized under China in every visitor pipeline.');

const visitorSyncSource = fs.readFileSync(path.join(root, 'public', 'homepage-sync-data.js'), 'utf8');
const visitorSyncMatch = visitorSyncSource.match(/window\.HOMEPAGE_SYNC_DATA\s*=\s*(\{[\s\S]*\});?\s*$/);
if (!visitorSyncMatch) {
  fail('Static homepage sync data is invalid.');
} else {
  const visitorSyncData = JSON.parse(visitorSyncMatch[1]);
  const weekly = visitorSyncData.visitorSnapshot?.weekly;
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(weekly?.weekStart || '')
    || !Array.isArray(weekly?.ranking)
    || !Number.isFinite(Number(weekly?.newVisitors))
  ) {
    fail('Static visitor fallback is missing a valid weekly snapshot.');
  } else {
    pass(`Static visitor fallback includes weekly data (${weekly.newVisitors} visits from ${weekly.ranking.length} countries).`);
  }
}

const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
if (/visitor-map-data\.js/.test(indexHtml)) fail('The large visitor map bundle is still loaded synchronously in index.html.');
else pass('Visitor map data is lazy-loaded instead of blocking every page.');

const visitorMapSource = fs.readFileSync(path.join(root, 'public', 'visitor-map-data.js'), 'utf8');
const visitorMapMatch = visitorMapSource.match(/window\.HOMEPAGE_VISITOR_WORLD_MAP\s*=\s*(\{[\s\S]*\});?\s*$/);
if (!visitorMapMatch) {
  fail('Visitor map data does not contain a valid HOMEPAGE_VISITOR_WORLD_MAP payload.');
} else {
  const visitorMap = JSON.parse(visitorMapMatch[1]);
  const countryGeometryNames = new Set((visitorMap.countries || []).map(country => String(country.name || '').trim()));
  const missingGeometry = (visitorMap.activeCountries || [])
    .filter((country) => (
      !String(country.d || '').trim()
      && !countryGeometryNames.has(String(country.geometryName || '').trim())
    ))
    .map((country) => `${country.code || '??'} (${country.name || 'Unknown'})`);
  if (missingGeometry.length) {
    fail(`Active visitor countries are missing map geometry: ${missingGeometry.join(', ')}`);
  } else {
    pass(`${visitorMap.activeCountries.length} active visitor countries resolve to map geometry.`);
  }
  const visitorMapBytes = Buffer.byteLength(visitorMapSource);
  if (visitorMapBytes > 300_000) {
    fail(`Visitor map bundle is too large (${Math.round(visitorMapBytes / 1024)} KB; expected at most 293 KB).`);
  } else {
    pass(`Visitor map bundle is optimized (${Math.round(visitorMapBytes / 1024)} KB).`);
  }
}

if (failures.length) {
  console.error('Homepage audit failed:\n');
  failures.forEach((message) => console.error(`- ${message}`));
  process.exit(1);
}

console.log(`Homepage audit passed (${checks.length} checks):`);
checks.forEach((message) => console.log(`- ${message}`));
