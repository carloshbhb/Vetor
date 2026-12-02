import { createClient } from '@supabase/supabase-js';
import path from 'path';
import { extractProductData, fetchBestSellers, generateAffiliateUrl, type ProductData } from './product-extractor';
import { generateVideoScript, type VideoScript } from './script-generator';
import { generateVoiceover, generateVoiceoverFromScript, combineAudioFiles, type TTSResult } from './tts';
import { fetchMediaAssets, prepareMediaForRemotion, type MediaFetchResult } from './media-fetcher';
import { scriptToSubtitles, type SubtitleEntry } from './script-generator';

export interface VideoQueueInput {
  productUrl: string;
  scheduledAt?: string;
  visualStyle?: 'standard' | 'stickman' | 'investigative';
  renderEngine?: 'auto' | 'remotion' | 'hyperframes' | 'lemo-opuscar';
}

export interface VideoQueueItem {
  id: string;
  product_url: string;
  review_url: string | null;
  product_title: string;
  product_category: string;
  product_price: string;
  product_image_url: string;
  affiliate_url: string;
  shortened_affiliate_url: string;
  script_text: string;
  script_hook: string;
  voiceover_url: string;
  voiceover_duration: number;
  media_assets: MediaFetchResult | Array<Record<string, unknown>>;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  error_message: string | null;
  video_url: string | null;
  youtube_video_id: string | null;
  youtube_url: string | null;
  scheduled_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

function getServiceSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) throw new Error('Supabase service client is not configured');
  return createClient(url, key);
}

export async function createVideoJob(input: VideoQueueInput): Promise<VideoQueueItem> {
  const productData = await extractProductData(input.productUrl);
  const affiliateUrl = generateAffiliateUrl(input.productUrl, productData.marketplace);
  const shortenedUrl = await shortenUrl(affiliateUrl);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.vetor.blog';
  const { data: matchingReview } = await getServiceSupabase()
    .from('reviews')
    .select('slug')
    .eq('status', 'published')
    .eq('product', productData.title)
    .limit(1)
    .maybeSingle();
  const reviewUrl = matchingReview?.slug
    ? new URL(`/reviews/${matchingReview.slug}/`, siteUrl).toString()
    : null;

  const { data, error } = await getServiceSupabase()
    .from('video_queue')
    .insert({
      product_url: input.productUrl,
      review_url: reviewUrl,
      product_title: productData.title,
      product_category: productData.category,
      product_price: productData.price,
      product_image_url: productData.imageUrl,
      affiliate_url: affiliateUrl,
      shortened_affiliate_url: shortenedUrl,
      ...((() => {
        const mediaAssets: Array<Record<string, string>> = [];
        if (input.visualStyle === 'stickman') {
          mediaAssets.push(
            { type: 'publication_format', format: 'long' },
            { type: 'visual_style', style: 'stickman' },
          );
        }
        if (input.visualStyle === 'investigative') {
          mediaAssets.push(
            { type: 'publication_format', format: 'short' },
            { type: 'visual_style', style: 'investigative' },
          );
        }
        if (input.renderEngine && input.renderEngine !== 'auto') {
          mediaAssets.push({ type: 'render_engine', requested: input.renderEngine });
        }
        return mediaAssets.length ? { media_assets: mediaAssets } : {};
      })()),
      status: 'pending',
      scheduled_at: input.scheduledAt || new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as VideoQueueItem;
}

export async function getPendingVideos(limit = 5): Promise<VideoQueueItem[]> {
  const { data, error } = await getServiceSupabase()
    .from('video_queue')
    .select('*')
    .eq('status', 'pending')
    .lte('scheduled_at', new Date().toISOString())
    .order('scheduled_at', { ascending: true })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data || []) as VideoQueueItem[];
}

export async function listVideoQueue(options?: {
  limit?: number;
  offset?: number;
  status?: VideoQueueItem["status"];
}): Promise<{ videos: VideoQueueItem[]; total: number }> {
  const limit = Math.min(Math.max(options?.limit ?? 50, 1), 100);
  const offset = Math.max(options?.offset ?? 0, 0);
  let query = getServiceSupabase()
    .from("video_queue")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });
  if (options?.status) query = query.eq("status", options.status);

  const { data, count, error } = await query.range(offset, offset + limit - 1);
  if (error) throw new Error(error.message);
  return { videos: (data || []) as VideoQueueItem[], total: count || 0 };
}

export async function getVideoQueueStats() {
  const statuses: VideoQueueItem["status"][] = ["pending", "processing", "completed", "failed"];
  const [{ count: total, error: totalError }, ...counts] = await Promise.all([
    getServiceSupabase().from("video_queue").select("id", { count: "exact", head: true }),
    ...statuses.map((status) =>
      getServiceSupabase().from("video_queue").select("id", { count: "exact", head: true }).eq("status", status)
    ),
  ]);
  if (totalError) throw new Error(totalError.message);
  const result: Record<string, number> = { total: total || 0 };
  statuses.forEach((status, index) => {
    if (counts[index].error) throw new Error(counts[index].error.message);
    result[status] = counts[index].count || 0;
  });
  return result as { total: number; pending: number; processing: number; completed: number; failed: number };
}

export async function getVideoById(id: string): Promise<VideoQueueItem | null> {
  const { data, error } = await getServiceSupabase()
    .from('video_queue')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) return null;
  return data as VideoQueueItem;
}

export async function updateVideoStatus(
  id: string,
  updates: Partial<VideoQueueItem>
): Promise<void> {
  const { error } = await getServiceSupabase()
    .from('video_queue')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function retryFailedVideo(id: string): Promise<boolean> {
  const { data, error } = await getServiceSupabase()
    .from("video_queue")
    .update({ status: "pending", error_message: null, started_at: null, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "failed")
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return Boolean(data);
}

export async function processVideoPipeline(videoId: string): Promise<{ success: boolean; videoUrl?: string; error?: string }> {
  const video = await getVideoById(videoId);
  if (!video) return { success: false, error: 'Video not found' };

  await updateVideoStatus(videoId, { status: 'processing', started_at: new Date().toISOString() });

  try {
    // Step 1: Generate script
    console.log('[1/6] Generating video script...');
    const productInfo = {
      title: video.product_title,
      category: video.product_category,
      price: video.product_price,
      specifications: {},
      marketplace: (video.product_url || '').includes('amazon') ? 'Amazon' :
                   (video.product_url || '').includes('shopee') ? 'Shopee' : 'Mercado Livre',
    };
    const script = await generateVideoScript(productInfo);
    
    await updateVideoStatus(videoId, {
      script_text: JSON.stringify(script),
      script_hook: script.hook,
    });

    // Step 2: Generate voiceover
    console.log('[2/6] Generating voiceover...');
    const audioDir = `/tmp/video-${videoId}/audio`;
    const voiceoverResults = await generateVoiceoverFromScript(script, audioDir);
    const combinedAudioPath = `/tmp/video-${videoId}/voiceover-combined.mp3`;
    
    await combineAudioFiles(
      voiceoverResults.map(r => r.audioPath),
      combinedAudioPath
    );

    const totalDuration = voiceoverResults.reduce((sum, r) => sum + r.duration, 0);
    
    await updateVideoStatus(videoId, {
      voiceover_url: combinedAudioPath,
      voiceover_duration: totalDuration,
    });

    // Step 3: Fetch media assets
    console.log('[3/6] Fetching media assets...');
    const brollKeywords = script.scenes.flatMap(s => s.brollKeywords);
    const mediaAssets = await fetchMediaAssets(
      video.product_image_url,
      brollKeywords
    );
    
    await updateVideoStatus(videoId, {
      media_assets: mediaAssets,
    });

    const publicBaseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.vetor.blog';
const mediaForRemotion = await prepareMediaForRemotion(mediaAssets, publicBaseUrl);
const subtitles = scriptToSubtitles(script);

const fps = 30;
const hookFrames = 3 * fps;
const scenesWithFrames = script.scenes.map((scene, index) => {
  const prevFrames = script.scenes.slice(0, index).reduce((sum, s) => sum + s.duration * fps, 0);
  return {
    ...scene,
    startFrame: hookFrames + prevFrames,
    endFrame: hookFrames + prevFrames + scene.duration * fps,
  };
});

const contentFrames = scenesWithFrames[scenesWithFrames.length - 1]?.endFrame - hookFrames || 0;
const scoreFrames = 4 * fps;
const ctaFrames = 4 * fps;
const totalDurationFrames = hookFrames + contentFrames + scoreFrames + ctaFrames;
const totalDurationSec = totalDurationFrames / fps;

const remotionData = {
  type: 'review' as const,
  title: video.product_title,
  imageUrl: video.product_image_url,
  score: 8.5,
  category: video.product_category,
  hook: script.hook,
  scenes: scenesWithFrames,
  callToAction: script.callToAction,
  audioUrl: `${publicBaseUrl}/api/audio/${video.id}`,
  subtitleEntries: subtitles,
  productImages: mediaForRemotion.productImages.length > 0 ? mediaForRemotion.productImages : [video.product_image_url],
  brollVideos: mediaForRemotion.brollVideos,
  totalDuration: totalDurationSec,
  fps,
};

    // Step 5: Mark as processing - Remotion rendering handled by GitHub Actions workflow
    await updateVideoStatus(videoId, {
      status: 'processing',
    });

    return { success: true };

  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Pipeline error:', error);
    await updateVideoStatus(videoId, {
      status: 'failed',
      error_message: message,
    });
    return { success: false, error: message };
  }
}

async function shortenUrl(url: string): Promise<string> {
  try {
    const response = await fetch(`https://api.tinyurl.com/create?url=${encodeURIComponent(url)}`);
    const data = await response.json();
    return data.data?.tiny_url || url;
  } catch {
    return url;
  }
}

export async function processPendingVideos(limit = 3): Promise<void> {
  const videos = await getPendingVideos(limit);
  console.log(`Found ${videos.length} pending videos`);

  for (const video of videos) {
    console.log(`Processing: ${video.product_title} (${video.id})`);
    await processVideoPipeline(video.id);
    
    // Small delay between videos
    await new Promise(r => setTimeout(r, 2000));
  }
}

export async function retryFailedVideos(limit = 3): Promise<void> {
  const { data, error } = await getServiceSupabase()
    .from('video_queue')
    .select('*')
    .eq('status', 'failed')
    .order('updated_at', { ascending: true })
    .limit(limit);

  if (error || !data) return;

  for (const video of data) {
    console.log(`Retrying: ${video.product_title} (${video.id})`);
    await updateVideoStatus(video.id, { status: 'pending', error_message: null });
    await processVideoPipeline(video.id);
    await new Promise(r => setTimeout(r, 2000));
  }
}

export async function createVideoJobsFromBestSellers(limit = 5): Promise<number> {
  const bestSellers = await fetchBestSellers();
  const selected = bestSellers.slice(0, limit);
  let created = 0;

  for (const item of selected) {
    try {
      await createVideoJob({ productUrl: item.product_url });
      created++;
    } catch (err) {
      console.error(`Failed to create video job for ${item.product_name}:`, err);
    }
  }

  return created;
}
