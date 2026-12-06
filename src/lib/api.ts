import type {
  BookingRecord,
  CategoryItem,
  Experience,
  ExperienceSlot,
  HostExperienceSummary,
  RatingBreakdown,
  Review,
} from '../types';

let hostToken = '';

export function clearHostToken() {
  hostToken = '';
}

export async function verifyHostToken(token: string) {
  await requestJson('/api/host/session', { headers: { Authorization: `Bearer ${token}` } });
  hostToken = token;
}

async function requestJson<T>(input: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set('Content-Type', 'application/json');
  if (input.startsWith('/api/host/') && hostToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${hostToken}`);
  }
  const res = await fetch(input, {
    ...init,
    headers,
    redirect: 'error',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      (data as { error_zh?: string; error?: string }).error_zh ||
      (data as { error?: string }).error ||
      `Request failed (${res.status})`;
    const err = new Error(msg) as Error & { errorEn?: string; status?: number };
    err.errorEn = (data as { error?: string }).error || msg;
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export async function fetchCategories(): Promise<CategoryItem[]> {
  const data = await requestJson<{ categories: CategoryItem[] }>('/api/categories');
  return data.categories;
}

export async function createHostCategory(payload: {
  slug?: string;
  name_zh: string;
  name_en: string;
  icon_name: string;
  sort_order?: number;
}): Promise<{ ok: boolean; category: CategoryItem }> {
  return requestJson('/api/host/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteHostCategory(slug: string): Promise<{ ok: boolean; slug: string }> {
  return requestJson(`/api/host/categories/${encodeURIComponent(slug)}`, {
    method: 'DELETE',
  });
}

export async function fetchExperiences(filters: {
  category?: string;
  q?: string;
  date?: string;
  guests?: number;
}): Promise<Experience[]> {
  const params = new URLSearchParams();
  if (filters.category && filters.category !== 'all') params.set('category', filters.category);
  if (filters.q) params.set('q', filters.q);
  if (filters.date) params.set('date', filters.date);
  if (filters.guests && filters.guests > 0) params.set('guests', String(filters.guests));

  const qs = params.toString();
  const data = await requestJson<{ experiences: Experience[] }>(
    `/api/experiences${qs ? `?${qs}` : ''}`
  );
  return data.experiences;
}

export async function fetchExperienceDetail(slugOrId: string): Promise<{
  experience: Experience;
  slots: ExperienceSlot[];
  reviews: Review[];
  rating_breakdown: RatingBreakdown;
}> {
  return requestJson(`/api/experiences/${encodeURIComponent(slugOrId)}`);
}

export async function createBooking(payload: {
  experience_id: string;
  slot_id: string;
  guest_name: string;
  guest_contact: string;
  adults: number;
  children: number;
  special_requests: string;
}): Promise<{
  booking: BookingRecord;
  slot: ExperienceSlot;
}> {
  return requestJson('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchHostBookings(filters?: {
  date?: string;
  experience_id?: string;
  status?: string;
}): Promise<BookingRecord[]> {
  const params = new URLSearchParams();
  if (filters?.date) params.set('date', filters.date);
  if (filters?.experience_id) params.set('experience_id', filters.experience_id);
  if (filters?.status && filters.status !== 'all') params.set('status', filters.status);
  const qs = params.toString();
  const data = await requestJson<{ bookings: BookingRecord[] }>(
    `/api/host/bookings${qs ? `?${qs}` : ''}`
  );
  return data.bookings;
}

export async function updateHostBookingStatus(
  bookingId: string,
  status: 'confirmed' | 'completed' | 'cancelled'
): Promise<{ ok: boolean }> {
  return requestJson(`/api/host/bookings/${encodeURIComponent(bookingId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function fetchHostExperiences(): Promise<HostExperienceSummary[]> {
  const data = await requestJson<{ experiences: HostExperienceSummary[] }>(
    '/api/host/experiences'
  );
  return data.experiences;
}

export async function createHostExperience(payload: Record<string, unknown>): Promise<{
  ok: boolean;
  id: string;
  slug: string;
}> {
  return requestJson('/api/host/experiences', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function toggleHostExperienceVerify(
  expId: string,
  isVerified: boolean
): Promise<{ ok: boolean; id: string; is_verified: boolean }> {
  return requestJson(`/api/host/experiences/${encodeURIComponent(expId)}/verify`, {
    method: 'PATCH',
    body: JSON.stringify({ is_verified: isVerified }),
  });
}

export async function batchGenerateHostSlots(payload: {
  experience_id: string;
  start_date?: string;
  days?: number;
  capacity?: number;
  sessions?: Array<{ start_time: string; end_time: string }>;
}): Promise<{
  ok: boolean;
  inserted_count: number;
  total_attempted: number;
}> {
  return requestJson('/api/host/slots/batch', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

const WISHLIST_STORAGE_KEY = 'ichtrip_wishlist';

export function getSavedWishlist(): string[] {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleWishlistId(id: string): string[] {
  const current = getSavedWishlist();
  const exists = current.includes(id);
  const next = exists ? current.filter((x) => x !== id) : [...current, id];
  localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next));
  return next;
}
