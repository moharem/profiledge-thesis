import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

const projectDirectory = join(dirname(fileURLToPath(import.meta.url)), '..');
const snapshotsDirectory = join(projectDirectory, 'dataset', 'snapshots');
const applicationDataMarkers = [
  '__NEXT_DATA__',
  '__NUXT__',
  '__remixContext',
  '__appData',
  '__APOLLO_STATE__',
];

function findSavedSnapshots() {
  if (!existsSync(snapshotsDirectory)) {
    return [];
  }

  return readdirSync(snapshotsDirectory)
    .filter((fileName) => fileName.endsWith('.html'))
    .sort()
    .map((fileName) => join(snapshotsDirectory, fileName));
}

function getRequestedFiles() {
  const requestedFiles = process.argv.slice(2);
  return requestedFiles.length > 0 ? requestedFiles : findSavedSnapshots();
}

function readMetaContent(document, selector) {
  return (document(selector).first().attr('content') ?? '').trim();
}

function containsJobPostingSchema(value) {
  if (Array.isArray(value)) {
    return value.some(containsJobPostingSchema);
  }

  if (!value || typeof value !== 'object') {
    return false;
  }

  const schemaTypes = Array.isArray(value['@type']) ? value['@type'] : [value['@type']];
  const isJobPosting = schemaTypes.some(
    (schemaType) => typeof schemaType === 'string' && schemaType.toLowerCase() === 'jobposting',
  );

  if (isJobPosting) {
    return true;
  }

  return Object.values(value).some(containsJobPostingSchema);
}

function inspectJsonLd(document) {
  let hasJobPosting = false;
  let invalidBlockCount = 0;

  document('script[type="application/ld+json"]').each((index, element) => {
    const jsonText = document(element).text().trim();

    if (!jsonText || hasJobPosting) {
      return;
    }

    try {
      hasJobPosting = containsJobPostingSchema(JSON.parse(jsonText));
    } catch {
      invalidBlockCount += 1;
    }
  });

  return { hasJobPosting, invalidBlockCount };
}

function inspectSavedPage(filePath) {
  if (!existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  const html = readFileSync(filePath, 'utf8');
  const document = cheerio.load(html);
  const pageTitle = document('title').first().text().replace(/\s+/g, ' ').trim();
  const metaDescription = readMetaContent(document, 'meta[name="description" i]');
  const openGraphTitle = readMetaContent(document, 'meta[property="og:title" i]');
  const openGraphDescription = readMetaContent(document, 'meta[property="og:description" i]');
  const jsonLdInspection = inspectJsonLd(document);
  const hasMicrodataJobPosting = document('[itemtype*="JobPosting" i]').length > 0;
  const hasApplicationJsonScript = document('script[type="application/json"]').length > 0;
  const hasApplicationDataMarker = applicationDataMarkers.some((marker) => html.includes(marker));

  return {
    fileName: basename(filePath),
    pageTitle,
    hasJsonLdJobPosting: jsonLdInspection.hasJobPosting,
    invalidJsonLdBlockCount: jsonLdInspection.invalidBlockCount,
    hasMicrodataJobPosting,
    metaDescriptionLength: metaDescription.length,
    hasOpenGraphTitle: openGraphTitle.length > 0,
    openGraphDescriptionLength: openGraphDescription.length,
    hasEmbeddedApplicationData: hasApplicationJsonScript || hasApplicationDataMarker,
  };
}

function yesOrNo(value) {
  return value ? 'yes' : 'no';
}

function printInspectionResult(result) {
  console.log(`File: ${result.fileName}`);
  console.log(`Page title: ${result.pageTitle || '(missing)'}`);
  console.log(`JSON-LD JobPosting: ${yesOrNo(result.hasJsonLdJobPosting)}`);
  console.log(`Invalid JSON-LD blocks: ${result.invalidJsonLdBlockCount}`);
  console.log(`Microdata JobPosting: ${yesOrNo(result.hasMicrodataJobPosting)}`);
  console.log(`Meta description length: ${result.metaDescriptionLength}`);
  console.log(`OpenGraph title: ${yesOrNo(result.hasOpenGraphTitle)}`);
  console.log(`OpenGraph description length: ${result.openGraphDescriptionLength}`);
  console.log(`Embedded application data: ${yesOrNo(result.hasEmbeddedApplicationData)}`);
}

function main() {
  const filesToInspect = getRequestedFiles();

  if (filesToInspect.length === 0) {
    console.error('No HTML snapshots found. Save a page in dataset/snapshots or provide a file path.');
    process.exitCode = 1;
    return;
  }

  filesToInspect.forEach((filePath, index) => {
    try {
      printInspectionResult(inspectSavedPage(filePath));
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    }

    if (index < filesToInspect.length - 1) {
      console.log('');
    }
  });
}

main();
