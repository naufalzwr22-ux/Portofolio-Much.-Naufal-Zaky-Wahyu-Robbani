import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addImageSlot,
  collectMediaRefs,
  duplicateProject,
  ensureAccessibleAppearance,
  filterProjects,
  filterVisualProjects,
  getContrastRatio,
  getVideoFormat,
  mergePortfolioStorage,
  parseVideoEmbed,
  removeImageSlot,
  reorderItem,
  resolvePublishedPortfolio,
  splitProjectsByMedium,
  splitVideoProjectsByFormat,
  updateImageSlot,
  validatePortfolioImport,
  buildStaticPublishBundle,
} from './portfolioLogic';
import { buildZipArchive, parseZipArchive } from './zipBackup';
import { DEFAULT_PORTFOLIO } from '../data/defaultPortfolio';

test('filterProjects filters by category and search query', () => {
  const all = filterProjects(DEFAULT_PORTFOLIO.projects, 'All Projects', '');
  assert.equal(all.length, DEFAULT_PORTFOLIO.projects.length);

  const videoOnly = filterProjects(DEFAULT_PORTFOLIO.projects, 'Video Editing', '');
  assert.equal(videoOnly.length, 3);
  assert.ok(videoOnly.every((v) => v.category === 'Video Editing'));

  const queryMatch = filterProjects(DEFAULT_PORTFOLIO.projects, 'All Projects', 'swiss');
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].id, 'proj-graphic-01');
});

test('splitProjectsByMedium separates visual/design items from video editing items', () => {
  const { visualProjects, videoProjects } = splitProjectsByMedium(DEFAULT_PORTFOLIO.projects);
  assert.ok(visualProjects.length >= 1);
  assert.ok(videoProjects.length >= 3);
  assert.ok(visualProjects.every((p) => p.category !== 'Video Editing'));
  assert.ok(videoProjects.every((p) => p.category === 'Video Editing'));
  assert.equal(visualProjects.length + videoProjects.length, DEFAULT_PORTFOLIO.projects.length);

  const graphicOnly = filterVisualProjects(DEFAULT_PORTFOLIO.projects, 'Graphic Design', '');
  assert.ok(graphicOnly.every((p) => p.category === 'Graphic Design'));
});

test('splitVideoProjectsByFormat separates short-form vertical reels and long-form horizontal videos', () => {
  const { videoProjects } = splitProjectsByMedium(DEFAULT_PORTFOLIO.projects);
  const { shortFormVideos, longFormVideos } = splitVideoProjectsByFormat(videoProjects);
  assert.equal(shortFormVideos.length, 2);
  assert.equal(longFormVideos.length, 1);
  assert.ok(shortFormVideos.some((v) => v.contextLabel === 'Cinematic Video'));
  assert.ok(shortFormVideos.some((v) => v.contextLabel === 'Simple Documentation'));
  assert.equal(getVideoFormat(longFormVideos[0]), 'long-horizontal');

  // Legacy project fallback without videoFormat field
  const legacyLong = {
    ...longFormVideos[0],
    videoFormat: undefined,
    title: 'Widescreen Documentary Cut',
  };
  assert.equal(getVideoFormat(legacyLong), 'long-horizontal');
});

test('addImageSlot, updateImageSlot, and removeImageSlot manage dynamic graphic design image slots', () => {
  const base = DEFAULT_PORTFOLIO.projects[0];
  const added1 = addImageSlot(base, '');
  const added2 = addImageSlot(added1, 'idb://slide_2');
  assert.equal(added2.additionalMediaRefs.length, base.additionalMediaRefs.length + 2);

  const updated = updateImageSlot(added2, base.additionalMediaRefs.length, 'idb://slide_1');
  assert.equal(updated.additionalMediaRefs[base.additionalMediaRefs.length], 'idb://slide_1');

  const removed = removeImageSlot(updated, base.additionalMediaRefs.length);
  assert.equal(removed.additionalMediaRefs.length, base.additionalMediaRefs.length + 1);
  assert.equal(removed.additionalMediaRefs[base.additionalMediaRefs.length], 'idb://slide_2');
});

test('duplicateProject inserts a copy immediately after target project', () => {
  const next = duplicateProject(DEFAULT_PORTFOLIO.projects, 'proj-graphic-01');
  assert.equal(next.length, DEFAULT_PORTFOLIO.projects.length + 1);
  assert.equal(next[1].title, `${DEFAULT_PORTFOLIO.projects[0].title} (Copy)`);
  assert.notEqual(next[1].id, DEFAULT_PORTFOLIO.projects[0].id);
});

test('reorderItem moves projects up and down safely', () => {
  const movedDown = reorderItem(['a', 'b', 'c'], 0, 'down');
  assert.deepEqual(movedDown, ['b', 'a', 'c']);
  const clamped = reorderItem(['a', 'b', 'c'], 0, 'up');
  assert.deepEqual(clamped, ['a', 'b', 'c']);
});

test('parseVideoEmbed parses YouTube, Vimeo, and direct video links', () => {
  assert.deepEqual(parseVideoEmbed(''), { kind: 'empty' });
  const yt = parseVideoEmbed('https://youtu.be/dQw4w9WgXcQ');
  assert.equal(yt.kind, 'youtube');
  const vm = parseVideoEmbed('https://vimeo.com/76979871');
  assert.equal(vm.kind, 'vimeo');
  const mp4 = parseVideoEmbed('idb://media_123');
  assert.deepEqual(mp4, { kind: 'direct', src: 'idb://media_123' });
});

test('ensureAccessibleAppearance blocks low-contrast unreadable text pairings', () => {
  assert.ok(getContrastRatio('#FFF9E8', '#202020') > 12);
  const bad = ensureAccessibleAppearance(
    {
      ...DEFAULT_PORTFOLIO.appearance,
      backgroundColor: '#FFF9E8',
      textColor: '#FFF2BF', // nearly invisible yellow-on-cream
    },
    DEFAULT_PORTFOLIO.appearance
  );
  assert.equal(bad.adjusted, true);
  assert.equal(bad.appearance.textColor, '#202020');
});

test('collectMediaRefs gathers idb:// references across profile and projects', () => {
  const custom = {
    ...DEFAULT_PORTFOLIO,
    profilePhoto: { ...DEFAULT_PORTFOLIO.profilePhoto, mediaRef: 'idb://portrait_1' },
    projects: [
      {
        ...DEFAULT_PORTFOLIO.projects[0],
        coverMediaRef: 'idb://cover_1',
        additionalMediaRefs: ['idb://extra_1'],
      },
    ],
  };
  const refs = collectMediaRefs(custom);
  assert.deepEqual(refs.sort(), ['cover_1', 'extra_1', 'portrait_1']);
});

test('mergePortfolioStorage and validatePortfolioImport handle valid and invalid backups', () => {
  const merged = mergePortfolioStorage(
    JSON.stringify({ personal: { fullName: 'Naufal Zaky' } }),
    DEFAULT_PORTFOLIO
  );
  assert.equal(merged.personal.fullName, 'Naufal Zaky');
  assert.equal(merged.projects.length, DEFAULT_PORTFOLIO.projects.length);

  const bad = validatePortfolioImport('not-json', DEFAULT_PORTFOLIO);
  assert.equal(bad.ok, false);

  const good = validatePortfolioImport(JSON.stringify(DEFAULT_PORTFOLIO), DEFAULT_PORTFOLIO);
  assert.equal(good.ok, true);
});

test('buildZipArchive and parseZipArchive round-trip JSON + binary media files', () => {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const jsonBytes = encoder.encode('{"hello":"yellow-creative"}');
  const fakeImg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

  const zip = buildZipArchive([
    { path: 'portfolio.json', data: jsonBytes },
    { path: 'media/portrait.jpg', data: fakeImg },
  ]);
  const extracted = parseZipArchive(zip);
  assert.equal(extracted.length, 2);
  assert.equal(extracted[0].path, 'portfolio.json');
  assert.equal(decoder.decode(extracted[0].data), '{"hello":"yellow-creative"}');
  assert.equal(extracted[1].path, 'media/portrait.jpg');
  assert.deepEqual(Array.from(extracted[1].data), [0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
});

test('buildStaticPublishBundle rewrites idb:// media refs to ./portfolio-data/media/ paths', () => {
  const sample = {
    ...DEFAULT_PORTFOLIO,
    profilePhoto: { ...DEFAULT_PORTFOLIO.profilePhoto, mediaRef: 'idb://pf_1' },
    projects: [
      {
        ...DEFAULT_PORTFOLIO.projects[0],
        coverMediaRef: 'idb://cov_1',
        additionalMediaRefs: ['idb://slot_2', 'https://example.com/keep.jpg'],
        videoUrl: 'idb://vid_1',
        beforeMediaRef: 'idb://bef_1',
        afterMediaRef: 'idb://aft_1',
      },
    ],
  };

  const bundle = buildStaticPublishBundle(
    sample,
    {
      pf_1: 'pf_1__avatar.jpg',
      cov_1: 'cov_1__poster.png',
      slot_2: 'slot_2__detail.jpg',
      vid_1: 'vid_1__reel.mp4',
      bef_1: 'bef_1__raw.jpg',
      aft_1: 'aft_1__graded.jpg',
    },
    1700000000000
  );

  assert.equal(bundle.published, true);
  assert.equal(bundle.publishedAt, 1700000000000);
  assert.equal(bundle.portfolio.profilePhoto.mediaRef, './portfolio-data/media/pf_1__avatar.jpg');
  assert.equal(bundle.portfolio.projects[0].coverMediaRef, './portfolio-data/media/cov_1__poster.png');
  assert.deepEqual(bundle.portfolio.projects[0].additionalMediaRefs, [
    './portfolio-data/media/slot_2__detail.jpg',
    'https://example.com/keep.jpg',
  ]);
  assert.equal(bundle.portfolio.projects[0].videoUrl, './portfolio-data/media/vid_1__reel.mp4');
  assert.equal(bundle.portfolio.projects[0].beforeMediaRef, './portfolio-data/media/bef_1__raw.jpg');
  assert.equal(bundle.portfolio.projects[0].afterMediaRef, './portfolio-data/media/aft_1__graded.jpg');
});

test('resolvePublishedPortfolio hydrates fresh visitors and respects newer publish timestamps', () => {
  const publishedBundle = {
    published: true,
    publishedAt: 2000,
    portfolio: {
      ...DEFAULT_PORTFOLIO,
      personal: { ...DEFAULT_PORTFOLIO.personal, fullName: 'Published Naufal' },
    },
  };

  // Fresh visitor with no localStorage gets published portfolio
  const fresh = resolvePublishedPortfolio(null, 0, publishedBundle, DEFAULT_PORTFOLIO);
  assert.equal(fresh.shouldApply, true);
  assert.equal(fresh.data.personal.fullName, 'Published Naufal');

  // Local edits are kept if no newer published bundle arrived
  const localRaw = JSON.stringify({
    ...DEFAULT_PORTFOLIO,
    personal: { ...DEFAULT_PORTFOLIO.personal, fullName: 'Local Draft Naufal' },
  });
  const keepLocal = resolvePublishedPortfolio(localRaw, 2000, publishedBundle, DEFAULT_PORTFOLIO);
  assert.equal(keepLocal.shouldApply, false);
  assert.equal(keepLocal.data.personal.fullName, 'Local Draft Naufal');

  // Newer published bundle overrides stale local state when publishedAt advances
  const newerBundle = {
    ...publishedBundle,
    publishedAt: 3000,
    portfolio: {
      ...DEFAULT_PORTFOLIO,
      personal: { ...DEFAULT_PORTFOLIO.personal, fullName: 'Updated GitHub Build' },
    },
  };
  const updated = resolvePublishedPortfolio(localRaw, 2000, newerBundle, DEFAULT_PORTFOLIO);
  assert.equal(updated.shouldApply, true);
  assert.equal(updated.data.personal.fullName, 'Updated GitHub Build');
});

