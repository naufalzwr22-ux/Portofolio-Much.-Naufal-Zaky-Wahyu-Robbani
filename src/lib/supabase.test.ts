import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkSupabaseConnection,
  supabase,
  SUPABASE_MEDIA_BUCKET,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
} from './supabase';

test('Supabase client initializes with correct Vite project credentials', () => {
  assert.equal(SUPABASE_URL, 'https://bzrorwrbegupejurdpwa.supabase.co');
  assert.equal(SUPABASE_PUBLISHABLE_KEY, 'sb_publishable_DjoKdlkFLFAXHUClc7RAog_8hd8f7Cr');
  assert.equal(SUPABASE_MEDIA_BUCKET, 'portfolio-media');

  const connection = checkSupabaseConnection();
  assert.equal(connection.ok, true);
  assert.equal(connection.bucket, 'portfolio-media');
  assert.equal(connection.url, 'https://bzrorwrbegupejurdpwa.supabase.co');
});

test('Supabase storage getPublicUrl formats cross-device public asset URLs correctly', () => {
  assert.ok(supabase);
  const filePath = 'owner-123/proj-456_cover.jpg';
  const { data } = supabase.storage.from(SUPABASE_MEDIA_BUCKET).getPublicUrl(filePath);

  assert.equal(
    data.publicUrl,
    'https://bzrorwrbegupejurdpwa.supabase.co/storage/v1/object/public/portfolio-media/owner-123/proj-456_cover.jpg'
  );
  assert.equal(data.publicUrl.startsWith('https://'), true);
});

test('Supabase storage enforces RLS: Anonymous uploads are rejected with 403 AccessDenied', async () => {
  assert.ok(supabase);
  // Verifies that permissive public upload policies are NOT present and RLS protects portfolio-media
  const dummyBuffer = Buffer.from('test-image-data');
  const { data, error } = await supabase.storage
    .from(SUPABASE_MEDIA_BUCKET)
    .upload('unauth-probe/probe.jpg', dummyBuffer, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  assert.equal(data, null);
  assert.notEqual(error, null);
  // Storage RLS returns 400 or 403 with AccessDenied
  assert.ok(
    error?.message?.toLowerCase().includes('row-level security') ||
      (error as unknown as { statusCode?: string })?.statusCode === '403' ||
      (error as unknown as { code?: string })?.code === 'AccessDenied'
  );
});
