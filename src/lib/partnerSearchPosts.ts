import { supabase } from '@/lib/supabaseClient';
import type { PartnerSearchPost } from '@/types';

type PartnerSearchPostDraft = Omit<PartnerSearchPost, 'id' | 'createdAt'>;

type PartnerSearchPostRow = {
  id: string;
  user_id: string;
  event_slug: string;
  event_name: string;
  event_date_label: string;
  event_location: string;
  event_region: string | null;
  event_country: string | null;
  event_flag_code: string | null;
  division_key: string;
  division_label: string;
  owner_name: string;
  contact_email: string | null;
  contact_wechat: string | null;
  contact_xiaohongshu: string | null;
  contact_douyin: string | null;
  owner_pb_open_seconds: number | null;
  owner_pb_open_formatted: string | null;
  owner_pb_pro_seconds: number | null;
  owner_pb_pro_formatted: string | null;
  show_pb: boolean;
  is_completed: boolean | null;
  created_at: string;
};

type PartnerSearchPostWriteRow = {
  user_id?: string;
  event_slug: string;
  event_name: string;
  event_date_label: string;
  event_location: string;
  event_region: string | null;
  event_country: string | null;
  event_flag_code: string | null;
  division_key: string;
  division_label: string;
  owner_name: string;
  contact_email: string | null;
  contact_wechat: string | null;
  contact_xiaohongshu: string | null;
  contact_douyin: string | null;
  owner_pb_open_seconds: number | null;
  owner_pb_open_formatted: string | null;
  owner_pb_pro_seconds: number | null;
  owner_pb_pro_formatted: string | null;
  show_pb: boolean;
  is_completed: boolean;
};

const PARTNER_SEARCH_REQUEST_TIMEOUT_MS = 15000;

async function withTimeout<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), PARTNER_SEARCH_REQUEST_TIMEOUT_MS);

  try {
    return await operation(controller.signal);
  } finally {
    window.clearTimeout(timeout);
  }
}

function optionalText(value?: string): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function requiredText(value?: string): string {
  return value?.trim() ?? '';
}

function optionalNumber(value?: number): number | null {
  return Number.isFinite(value) ? value : null;
}

function toPost(row: PartnerSearchPostRow): PartnerSearchPost {
  return {
    id: row.id,
    eventSlug: row.event_slug,
    eventName: row.event_name,
    eventDateLabel: row.event_date_label,
    eventLocation: row.event_location,
    eventRegion: row.event_region ?? undefined,
    eventCountry: row.event_country ?? undefined,
    eventFlagCode: row.event_flag_code ?? undefined,
    divisionKey: row.division_key,
    divisionLabel: row.division_label,
    ownerName: row.owner_name,
    contactEmail: row.contact_email ?? undefined,
    contactWechat: row.contact_wechat ?? undefined,
    contactXiaohongshu: row.contact_xiaohongshu ?? undefined,
    contactDouyin: row.contact_douyin ?? undefined,
    ownerPbOpenSeconds: row.owner_pb_open_seconds ?? undefined,
    ownerPbOpenFormatted: row.owner_pb_open_formatted ?? undefined,
    ownerPbProSeconds: row.owner_pb_pro_seconds ?? undefined,
    ownerPbProFormatted: row.owner_pb_pro_formatted ?? undefined,
    showPb: row.show_pb,
    isCompleted: row.is_completed ?? false,
    createdAt: row.created_at,
    userId: row.user_id,
  };
}

function toWriteRow(post: PartnerSearchPostDraft): PartnerSearchPostWriteRow {
  return {
    event_slug: requiredText(post.eventSlug),
    event_name: requiredText(post.eventName),
    event_date_label: requiredText(post.eventDateLabel),
    event_location: requiredText(post.eventLocation),
    event_region: optionalText(post.eventRegion),
    event_country: optionalText(post.eventCountry),
    event_flag_code: optionalText(post.eventFlagCode),
    division_key: requiredText(post.divisionKey),
    division_label: requiredText(post.divisionLabel),
    owner_name: requiredText(post.ownerName),
    contact_email: optionalText(post.contactEmail),
    contact_wechat: optionalText(post.contactWechat),
    contact_xiaohongshu: optionalText(post.contactXiaohongshu),
    contact_douyin: optionalText(post.contactDouyin),
    owner_pb_open_seconds: optionalNumber(post.ownerPbOpenSeconds),
    owner_pb_open_formatted: optionalText(post.ownerPbOpenFormatted),
    owner_pb_pro_seconds: optionalNumber(post.ownerPbProSeconds),
    owner_pb_pro_formatted: optionalText(post.ownerPbProFormatted),
    show_pb: post.showPb ?? true,
    is_completed: post.isCompleted ?? false,
  };
}

async function getCurrentUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const userId = data.session?.user.id;
  if (!userId) throw new Error('You need to be signed in to manage partner posts.');
  return userId;
}

export async function loadPartnerSearchPosts(): Promise<PartnerSearchPost[]> {
  const { data, error } = await withTimeout((signal) =>
    supabase
      .from('partner_search_posts')
      .select('*')
      .order('created_at', { ascending: false })
      .abortSignal(signal)
  );

  if (error) throw error;
  return ((data ?? []) as PartnerSearchPostRow[]).map(toPost);
}

export async function createPartnerSearchPost(post: PartnerSearchPostDraft): Promise<PartnerSearchPost> {
  const userId = await getCurrentUserId();
  const row: PartnerSearchPostWriteRow = {
    ...toWriteRow(post),
    user_id: userId,
  };

  const { data, error } = await withTimeout((signal) =>
    supabase
      .from('partner_search_posts')
      .insert(row)
      .select('*')
      .single()
      .abortSignal(signal)
  );

  if (error) throw error;
  return toPost(data as PartnerSearchPostRow);
}

export async function updatePartnerSearchPost(postId: string, post: PartnerSearchPostDraft): Promise<PartnerSearchPost> {
  const userId = await getCurrentUserId();
  const { data, error } = await withTimeout((signal) =>
    supabase
      .from('partner_search_posts')
      .update(toWriteRow(post))
      .eq('id', postId)
      .eq('user_id', userId)
      .select('*')
      .single()
      .abortSignal(signal)
  );

  if (error) throw error;
  return toPost(data as PartnerSearchPostRow);
}

export async function deletePartnerSearchPost(postId: string): Promise<void> {
  const userId = await getCurrentUserId();
  const { error } = await withTimeout((signal) =>
    supabase
      .from('partner_search_posts')
      .delete()
      .eq('id', postId)
      .eq('user_id', userId)
      .abortSignal(signal)
  );

  if (error) throw error;
}
