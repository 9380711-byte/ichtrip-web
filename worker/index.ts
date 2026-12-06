export interface Env {
  HOST_ADMIN_TOKEN?: string;
  DB: D1Database;
  ASSETS: Fetcher;
}

interface ExperienceRow {
  id: string;
  slug: string;
  category: string;
  destination_zh: string;
  destination_en: string;
  province_zh: string;
  province_en: string;
  title_zh: string;
  title_en: string;
  subtitle_zh: string;
  subtitle_en: string;
  description_zh: string;
  description_en: string;
  inheritor_name_zh: string;
  inheritor_name_en: string;
  inheritor_title_zh: string;
  inheritor_title_en: string;
  inheritor_bio_zh: string;
  inheritor_bio_en: string;
  inheritor_avatar: string;
  studio_name_zh: string;
  studio_name_en: string;
  host_auth_type: 'official_inheritor' | 'local_artisan';
  heritage_level: 'national' | 'provincial' | 'municipal' | 'none';
  heritage_project_name: string;
  certificate_no?: string;
  certificate_proof_url?: string;
  is_verified: number;
  duration_hours: number;
  max_group_size: number;
  price_cny: number;
  insurance_fee_cny: number;
  rating: number;
  review_count: number;
  images_json: string;
  highlights_json: string;
  timeline_json: string;
  inclusions_json: string;
  meeting_point_zh: string;
  meeting_point_en: string;
  transit_tips_zh: string;
  transit_tips_en: string;
  featured: number;
  created_at: string;
  available_spots?: number;
  next_slot_date?: string | null;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function errorResponse(message: string, messageZh: string, status = 400): Response {
  return jsonResponse({ error: message, error_zh: messageZh }, status);
}

function safeParseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function formatExperience(row: ExperienceRow) {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    destination_zh: row.destination_zh,
    destination_en: row.destination_en,
    province_zh: row.province_zh,
    province_en: row.province_en,
    title_zh: row.title_zh,
    title_en: row.title_en,
    subtitle_zh: row.subtitle_zh,
    subtitle_en: row.subtitle_en,
    description_zh: row.description_zh,
    description_en: row.description_en,
    inheritor_name_zh: row.inheritor_name_zh,
    inheritor_name_en: row.inheritor_name_en,
    inheritor_title_zh: row.inheritor_title_zh,
    inheritor_title_en: row.inheritor_title_en,
    inheritor_bio_zh: row.inheritor_bio_zh,
    inheritor_bio_en: row.inheritor_bio_en,
    inheritor_avatar: row.inheritor_avatar,
    studio_name_zh: row.studio_name_zh,
    studio_name_en: row.studio_name_en,
    host_auth_type: row.host_auth_type || 'official_inheritor',
    heritage_level: row.heritage_level || 'none',
    heritage_project_name: row.heritage_project_name || '',
    is_verified: Boolean(row.is_verified),
    duration_hours: row.duration_hours,
    max_group_size: row.max_group_size,
    price_cny: row.price_cny,
    insurance_fee_cny: row.insurance_fee_cny,
    rating: row.rating,
    review_count: row.review_count,
    images: safeParseJson<string[]>(row.images_json, []),
    highlights: safeParseJson<Array<{ zh: string; en: string }>>(row.highlights_json, []),
    timeline: safeParseJson<
      Array<{
        time_zh: string;
        time_en: string;
        title_zh: string;
        title_en: string;
        desc_zh: string;
        desc_en: string;
      }>
    >(row.timeline_json, []),
    inclusions: safeParseJson<Array<{ zh: string; en: string }>>(row.inclusions_json, []),
    meeting_point_zh: row.meeting_point_zh,
    meeting_point_en: row.meeting_point_en,
    transit_tips_zh: row.transit_tips_zh,
    transit_tips_en: row.transit_tips_en,
    featured: Boolean(row.featured),
    created_at: row.created_at,
    available_spots: row.available_spots ?? null,
    next_slot_date: row.next_slot_date ?? null,
  };
}

function normalizeSlug(value: string, limit: number): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-')
    .slice(0, limit).replace(/^-+|-+$/g, '');
}

function generateId(prefix: string): string {
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 10);
  return `${prefix}_${rand}`;
}

function generateBookingCode(): string {
  const now = new Date();
  const ym = `${String(now.getUTCFullYear()).slice(-2)}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < 4; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `ICH-${ym}-${suffix}`;
}

function addDaysIso(baseDateStr: string, daysToAdd: number): string {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + daysToAdd));
  return dt.toISOString().slice(0, 10);
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

async function handleGetExperiences(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const category = url.searchParams.get('category')?.trim() || '';
  const q = url.searchParams.get('q')?.trim() || '';
  const date = url.searchParams.get('date')?.trim() || '';
  const guestsRaw = Number(url.searchParams.get('guests') || '0');
  const guests = Number.isFinite(guestsRaw) && guestsRaw > 0 ? Math.floor(guestsRaw) : 0;

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (category && category !== 'all') {
    conditions.push('e.category = ?');
    params.push(category);
  }

  if (q) {
    const like = `%${q}%`;
    conditions.push(
      '(e.destination_zh LIKE ? OR e.destination_en LIKE ? OR e.province_zh LIKE ? OR e.province_en LIKE ? OR e.title_zh LIKE ? OR e.title_en LIKE ? OR e.inheritor_name_zh LIKE ? OR e.inheritor_name_en LIKE ?)'
    );
    params.push(like, like, like, like, like, like, like, like);
  }

  if (date) {
    const minGuests = Math.max(1, guests);
    conditions.push(
      `EXISTS (
        SELECT 1 FROM experience_slots s
        WHERE s.experience_id = e.id
          AND s.slot_date = ?
          AND s.status = 'open'
          AND (s.capacity - s.booked_count) >= ?
      )`
    );
    params.push(date, minGuests);
  } else if (guests > 0) {
    conditions.push(
      `EXISTS (
        SELECT 1 FROM experience_slots s
        WHERE s.experience_id = e.id
          AND s.slot_date >= date('now')
          AND s.status = 'open'
          AND (s.capacity - s.booked_count) >= ?
      )`
    );
    params.push(guests);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT
      e.*,
      (
        SELECT COALESCE(SUM(s.capacity - s.booked_count), 0)
        FROM experience_slots s
        WHERE s.experience_id = e.id
          AND s.slot_date >= date('now')
          AND s.status = 'open'
          AND s.capacity > s.booked_count
      ) AS available_spots,
      (
        SELECT MIN(s.slot_date)
        FROM experience_slots s
        WHERE s.experience_id = e.id
          AND s.slot_date >= date('now')
          AND s.status = 'open'
          AND s.capacity > s.booked_count
      ) AS next_slot_date
    FROM experiences e
    ${whereClause}
    ORDER BY e.featured DESC, e.rating DESC, e.created_at DESC
  `;

  const result = await env.DB.prepare(sql).bind(...params).all<ExperienceRow>();
  return jsonResponse({
    experiences: (result.results || []).map(formatExperience),
  });
}

async function handleGetExperienceDetail(slugOrId: string, env: Env): Promise<Response> {
  const expRow = await env.DB.prepare(
    'SELECT * FROM experiences WHERE id = ? OR slug = ? LIMIT 1'
  )
    .bind(slugOrId, slugOrId)
    .first<ExperienceRow>();

  if (!expRow) {
    return errorResponse('Experience not found', '未找到该非遗体验项目', 404);
  }

  const slotsResult = await env.DB.prepare(
    `SELECT id, experience_id, slot_date, start_time, end_time, capacity, booked_count, status,
            (capacity - booked_count) AS remaining
     FROM experience_slots
     WHERE experience_id = ?
       AND slot_date >= date('now')
     ORDER BY slot_date ASC, start_time ASC`
  )
    .bind(expRow.id)
    .all();

  const reviewsResult = await env.DB.prepare(
    `SELECT * FROM reviews
     WHERE experience_id = ?
     ORDER BY visit_date DESC, created_at DESC`
  )
    .bind(expRow.id)
    .all<{
      id: string;
      experience_id: string;
      author_name: string;
      author_origin_zh: string;
      author_origin_en: string;
      rating: number;
      craft_score: number;
      story_score: number;
      hospitality_score: number;
      value_score: number;
      comment_zh: string;
      comment_en: string;
      visit_date: string;
      created_at: string;
    }>();

  const reviews = reviewsResult.results || [];
  const count = reviews.length;
  const avg = (key: 'craft_score' | 'story_score' | 'hospitality_score' | 'value_score') =>
    count > 0
      ? Number((reviews.reduce((acc, r) => acc + Number(r[key] || 5), 0) / count).toFixed(2))
      : 4.95;

  return jsonResponse({
    experience: formatExperience(expRow),
    slots: slotsResult.results || [],
    reviews,
    rating_breakdown: {
      craft: avg('craft_score'),
      storytelling: avg('story_score'),
      hospitality: avg('hospitality_score'),
      value: avg('value_score'),
    },
  });
}

async function handleCreateBooking(request: Request, env: Env): Promise<Response> {
  const body = (await request.json().catch(() => null)) as {
    experience_id?: string;
    slot_id?: string;
    guest_name?: string;
    guest_contact?: string;
    adults?: number;
    children?: number;
    special_requests?: string;
  } | null;

  if (!body) {
    return errorResponse('Invalid JSON payload', '请求数据格式无效', 400);
  }

  const experienceId = String(body.experience_id || '').trim();
  const slotId = String(body.slot_id || '').trim();
  const guestName = String(body.guest_name || '').trim();
  const guestContact = String(body.guest_contact || '').trim();
  const adults = body.adults ?? 1;
  const children = body.children ?? 0;
  const totalGuests = adults + children;
  if (!Number.isSafeInteger(adults) || adults < 1 || !Number.isSafeInteger(children) ||
      children < 0 || !Number.isSafeInteger(totalGuests)) {
    return errorResponse('Invalid guest counts', '人数必须为有效整数', 400);
  }
  const specialRequests = String(body.special_requests || '').trim().slice(0, 500);

  if (!experienceId || !slotId || !guestName || !guestContact) {
    return errorResponse(
      'Please complete guest name, contact, and time slot.',
      '请完整填写预订人姓名、联系方式并选择体验场次。',
      400
    );
  }

  const expRow = await env.DB.prepare(
    'SELECT id, price_cny, insurance_fee_cny, title_zh, title_en FROM experiences WHERE id = ? LIMIT 1'
  )
    .bind(experienceId)
    .first<{
      id: string;
      price_cny: number;
      insurance_fee_cny: number;
      title_zh: string;
      title_en: string;
    }>();

  if (!expRow) {
    return errorResponse('Experience not found', '体验项目不存在', 404);
  }

  const reserve = env.DB.prepare(
    `UPDATE experience_slots
     SET booked_count = booked_count + ?1
     WHERE id = ?2
       AND experience_id = ?3
       AND status = 'open'
       AND slot_date >= date('now') AND remaining_capacity >= ?1`
  )
    .bind(totalGuests, slotId, experienceId);
  const unitPrice = expRow.price_cny;
  const insuranceFee = expRow.insurance_fee_cny * totalGuests;
  // Children under 12 enjoy 80% tuition rate
  const subtotal = Math.round(adults * unitPrice + children * unitPrice * 0.8);
  const totalPrice = subtotal + insuranceFee;

  const bookingId = generateId('bkg');
  const bookingCode = generateBookingCode();

  const insert = env.DB.prepare(
      `INSERT INTO bookings (
        id, booking_code, experience_id, slot_id, guest_name, guest_contact,
        adults, children, total_guests, unit_price_cny, insurance_fee_cny,
        total_price_cny, special_requests, status
      ) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, 'confirmed' WHERE changes() = 1`
    )
      .bind(
        bookingId,
        bookingCode,
        experienceId,
        slotId,
        guestName,
        guestContact,
        adults,
        children,
        totalGuests,
        unitPrice,
        insuranceFee,
        totalPrice,
        specialRequests
      );
  const [updateRes] = await env.DB.batch([reserve, insert]);
  if (updateRes.meta.changes !== 1) {
    return errorResponse(
      'Sorry, this time slot does not have enough remaining spots.',
      '抱歉，该场次剩余名额不足，请选择其他场次或减少人数。',
      409
    );
  }

  const updatedSlot = await env.DB.prepare(
    `SELECT id, slot_date, start_time, end_time, capacity, booked_count,
            (capacity - booked_count) AS remaining
     FROM experience_slots WHERE id = ?`
  )
    .bind(slotId)
    .first();

  return jsonResponse(
    {
      booking: {
        id: bookingId,
        booking_code: bookingCode,
        experience_id: experienceId,
        experience_title_zh: expRow.title_zh,
        experience_title_en: expRow.title_en,
        slot_id: slotId,
        guest_name: guestName,
        guest_contact: guestContact,
        adults,
        children,
        total_guests: totalGuests,
        unit_price_cny: unitPrice,
        insurance_fee_cny: insuranceFee,
        total_price_cny: totalPrice,
        special_requests: specialRequests,
        status: 'confirmed',
      },
      slot: updatedSlot,
    },
    201
  );
}

async function handleHostGetBookings(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const date = url.searchParams.get('date')?.trim() || '';
  const experienceId = url.searchParams.get('experience_id')?.trim() || '';
  const status = url.searchParams.get('status')?.trim() || '';

  const conditions: string[] = [];
  const params: string[] = [];

  if (date) {
    conditions.push('s.slot_date = ?');
    params.push(date);
  }
  if (experienceId) {
    conditions.push('b.experience_id = ?');
    params.push(experienceId);
  }
  if (status && status !== 'all') {
    conditions.push('b.status = ?');
    params.push(status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT
      b.*,
      e.title_zh AS experience_title_zh,
      e.title_en AS experience_title_en,
      e.destination_zh,
      e.destination_en,
      e.slug AS experience_slug,
      s.slot_date,
      s.start_time,
      s.end_time,
      s.capacity,
      s.booked_count
    FROM bookings b
    JOIN experiences e ON b.experience_id = e.id
    JOIN experience_slots s ON b.slot_id = s.id
    ${whereClause}
    ORDER BY s.slot_date ASC, s.start_time ASC, b.created_at DESC
  `;

  const result = await env.DB.prepare(sql).bind(...params).all();
  return jsonResponse({ bookings: result.results || [] });
}

async function handleHostUpdateBookingStatus(
  bookingId: string,
  request: Request,
  env: Env
): Promise<Response> {
  const body = (await request.json().catch(() => null)) as { status?: string } | null;
  const nextStatus = body?.status;

  if (!nextStatus || !['confirmed', 'completed', 'cancelled'].includes(nextStatus)) {
    return errorResponse('Invalid booking status', '订单状态无效', 400);
  }

  const existing = await env.DB.prepare(
    'SELECT id, slot_id, total_guests, status FROM bookings WHERE id = ? LIMIT 1'
  )
    .bind(bookingId)
    .first<{ id: string; slot_id: string; total_guests: number; status: string }>();

  if (!existing) {
    return errorResponse('Booking not found', '订单不存在', 404);
  }

  if (existing.status === nextStatus) {
    return jsonResponse({ ok: true, status: nextStatus });
  }

  const cancelling = nextStatus === 'cancelled';
  const changesInventory = cancelling || existing.status === 'cancelled';
  const statements: D1PreparedStatement[] = [];
  if (changesInventory) {
    const guard = cancelling ? 'booked_count >= ?1' : "remaining_capacity >= ?1 AND status = 'open'";
    statements.push(env.DB.prepare(
      `UPDATE experience_slots SET booked_count = booked_count + ?2
       WHERE id = ?3 AND ${guard}
       AND EXISTS (SELECT 1 FROM bookings WHERE id = ?4 AND status = ?5)`
    ).bind(existing.total_guests, cancelling ? -existing.total_guests : existing.total_guests,
      existing.slot_id, bookingId, existing.status));
  }
  statements.push(env.DB.prepare(
    `UPDATE bookings SET status = ? WHERE id = ? AND status = ?
     ${changesInventory ? 'AND changes() = 1' : ''}`
  ).bind(nextStatus, bookingId, existing.status));
  const results = await env.DB.batch(statements);
  if (!results[results.length - 1].meta.changes) {
    const current = await env.DB.prepare('SELECT status FROM bookings WHERE id = ?')
      .bind(bookingId).first<{ status: string }>();
    if (current?.status !== nextStatus) {
      return errorResponse('Booking status or availability changed', '订单状态或剩余名额已变更', 409);
    }
  }
  return jsonResponse({ ok: true, id: bookingId, status: nextStatus });
}

async function handleHostGetExperiences(env: Env): Promise<Response> {
  const sql = `
    SELECT
      e.*,
      (
        SELECT COUNT(*) FROM experience_slots s
        WHERE s.experience_id = e.id AND s.slot_date >= date('now')
      ) AS upcoming_slot_count,
      (
        SELECT COALESCE(SUM(s.capacity - s.booked_count), 0)
        FROM experience_slots s
        WHERE s.experience_id = e.id AND s.slot_date >= date('now') AND s.status = 'open'
      ) AS available_spots
    FROM experiences e
    ORDER BY e.created_at DESC
  `;
  const result = await env.DB.prepare(sql).all();
  return jsonResponse({ experiences: result.results || [] });
}

async function handleHostCreateExperience(request: Request, env: Env): Promise<Response> {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return errorResponse('Invalid JSON payload', '请求数据无效', 400);
  }

  const requiredFields = [
    'category',
    'destination_zh',
    'destination_en',
    'title_zh',
    'title_en',
    'inheritor_name_zh',
    'inheritor_name_en',
  ];

  for (const field of requiredFields) {
    if (!String(body[field] || '').trim()) {
      return errorResponse(`Missing field: ${field}`, `缺少必填字段：${field}`, 400);
    }
  }

  const id = generateId('exp');
  const baseSlug = normalizeSlug(String(body.title_en), 48);
  const slug = `${baseSlug || 'ich-experience'}-${id.slice(4)}`;

  const defaultImages = [
    'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1590422749897-47036da0b0ff?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1595351298020-038700609878?auto=format&fit=crop&w=1200&q=80',
  ];

  const images =
    Array.isArray(body.images) && body.images.length >= 1
      ? body.images.map(String).filter(Boolean)
      : defaultImages;
  while (images.length < 5) {
    images.push(defaultImages[images.length % defaultImages.length]);
  }

  const highlights = Array.isArray(body.highlights)
    ? body.highlights
    : [
        {
          zh: '非遗传承人一对一指导核心造物技法',
          en: 'One-on-one master guidance on traditional techniques',
        },
        {
          zh: '亲手完成一件可带走的专属非遗作品',
          en: 'Craft and take home your own authentic handmade piece',
        },
        {
          zh: '沉浸式探访百年老字号或山野造物工坊',
          en: 'Intimate studio visit with local tea and cultural stories',
        },
      ];

  const timeline = Array.isArray(body.timeline)
    ? body.timeline
    : [
        {
          time_zh: '00:00 - 00:30',
          time_en: '00:00 - 00:30',
          title_zh: '入室品茗与非遗器物赏析',
          title_en: 'Welcome Tea & Craft Lineage Introduction',
          desc_zh: '传承人讲解技艺源流、工具构造与原材料风土。',
          desc_en: 'Meet the master, explore archival tools, and learn raw material provenance.',
        },
        {
          time_zh: '00:30 - 02:00',
          time_en: '00:30 - 02:00',
          title_zh: '核心造物工序亲手实操',
          title_en: 'Hands-On Masterclass & Crafting',
          desc_zh: '在导师手把手指导下完成核心手工工序。',
          desc_en: 'Step-by-step guided making using traditional hand tools.',
        },
        {
          time_zh: '02:00 - 02:30',
          time_en: '02:00 - 02:30',
          title_zh: '落款装裱与作品礼盒打包',
          title_en: 'Finishing Seal & Custom Packaging',
          desc_zh: '为作品钤印落款，使用定制环保礼盒妥善包装带走。',
          desc_en: 'Add your personal artisan seal and pack your piece for travel.',
        },
      ];

  const inclusions = Array.isArray(body.inclusions)
    ? body.inclusions
    : [
        { zh: '全套传统原材料与专业手工工具使用', en: 'All authentic raw materials & artisan tools' },
        { zh: '当地名茶茶歇与手作点心', en: 'Local artisanal tea & seasonal refreshments' },
        { zh: '可带走的个人亲手完成作品及定制礼盒', en: 'Finished handmade piece with custom gift box' },
        { zh: '体验期间基础人身意外险', en: 'Basic workshop participant insurance' },
      ];

  const durationHours = Number(body.duration_hours || 2.5);
  const maxGroupSize = Math.max(1, Number(body.max_group_size || 8));
  const priceCny = Math.max(1, Number(body.price_cny || 480));
  const insuranceFeeCny = Math.max(0, Number(body.insurance_fee_cny ?? 30));

  const hostAuthType =
    body.host_auth_type === 'local_artisan' ? 'local_artisan' : 'official_inheritor';
  const validLevels = ['national', 'provincial', 'municipal', 'none'];
  const heritageLevel = validLevels.includes(String(body.heritage_level))
    ? String(body.heritage_level)
    : 'none';
  const heritageProjectName = String(body.heritage_project_name || '').trim();
  const certificateNo = String(body.certificate_no || '').trim();
  const certificateProofUrl = String(body.certificate_proof_url || '').trim();
  const isVerified = body.is_verified === true || body.is_verified === 1 ? 1 : 0;

  await env.DB.prepare(
    `INSERT INTO experiences (
      id, slug, category,
      destination_zh, destination_en, province_zh, province_en,
      title_zh, title_en, subtitle_zh, subtitle_en,
      description_zh, description_en,
      inheritor_name_zh, inheritor_name_en, inheritor_title_zh, inheritor_title_en,
      inheritor_bio_zh, inheritor_bio_en, inheritor_avatar,
      studio_name_zh, studio_name_en,
      host_auth_type, heritage_level, heritage_project_name, certificate_no, certificate_proof_url, is_verified,
      duration_hours, max_group_size, price_cny, insurance_fee_cny,
      rating, review_count,
      images_json, highlights_json, timeline_json, inclusions_json,
      meeting_point_zh, meeting_point_en, transit_tips_zh, transit_tips_en,
      featured
    ) VALUES (
      ?1, ?2, ?3,
      ?4, ?5, ?6, ?7,
      ?8, ?9, ?10, ?11,
      ?12, ?13,
      ?14, ?15, ?16, ?17,
      ?18, ?19, ?20,
      ?21, ?22,
      ?23, ?24, ?25, ?26, ?27, ?28,
      ?29, ?30, ?31, ?32,
      5.0, 0,
      ?33, ?34, ?35, ?36,
      ?37, ?38, ?39, ?40,
      0
    )`
  )
    .bind(
      id,
      slug,
      String(body.category),
      String(body.destination_zh),
      String(body.destination_en),
      String(body.province_zh || body.destination_zh),
      String(body.province_en || body.destination_en),
      String(body.title_zh),
      String(body.title_en),
      String(body.subtitle_zh || '非遗传承人私邸工坊沉浸式造物体验'),
      String(body.subtitle_en || 'Intimate studio workshop with an ICH master'),
      String(
        body.description_zh ||
          '深入非遗传承人工作室，跟随匠人从原材料处理到器物成形，体验时间沉淀的手作之美。'
      ),
      String(
        body.description_en ||
          'Step inside an intimate heritage atelier to learn authentic traditional craft methods directly from a lineage master.'
      ),
      String(body.inheritor_name_zh),
      String(body.inheritor_name_en),
      String(body.inheritor_title_zh || '省级非物质文化遗产代表性传承人'),
      String(body.inheritor_title_en || 'Provincial ICH Representative Inheritor'),
      String(
        body.inheritor_bio_zh ||
          '深耕传统造物二十余年，致力于当代生活美学与古老技艺的活态传承。'
      ),
      String(
        body.inheritor_bio_en ||
          'Dedicated for over two decades to preserving regional heritage techniques through living studio craft.'
      ),
      String(
        body.inheritor_avatar ||
          'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80'
      ),
      String(body.studio_name_zh || `${String(body.inheritor_name_zh)}造物工坊`),
      String(body.studio_name_en || `${String(body.inheritor_name_en)} Heritage Studio`),
      hostAuthType,
      heritageLevel,
      heritageProjectName,
      certificateNo,
      certificateProofUrl,
      isVerified,
      durationHours,
      maxGroupSize,
      priceCny,
      insuranceFeeCny,
      JSON.stringify(images),
      JSON.stringify(highlights),
      JSON.stringify(timeline),
      JSON.stringify(inclusions),
      String(body.meeting_point_zh || `${String(body.destination_zh)}传统手工艺街区入口`),
      String(body.meeting_point_en || `${String(body.destination_en)} Heritage Craft Quarter`),
      String(
        body.transit_tips_zh || '建议提前 15 分钟抵达，工坊门前可停靠接驳车，预订后将发送精准定位。'
      ),
      String(
        body.transit_tips_en ||
          'Arrive 15 minutes early; exact pin and shuttle instructions are sent upon confirmation.'
      )
    )
    .run();

  return jsonResponse({ ok: true, id, slug }, 201);
}

async function handleHostToggleExperienceVerify(
  expId: string,
  request: Request,
  env: Env
): Promise<Response> {
  const body = (await request.json().catch(() => null)) as { is_verified?: boolean | number } | null;
  const existing = await env.DB.prepare('SELECT id, is_verified FROM experiences WHERE id = ? LIMIT 1')
    .bind(expId)
    .first<{ id: string; is_verified: number }>();

  if (!existing) {
    return errorResponse('Experience not found', '体验项目不存在', 404);
  }

  const nextVerified =
    body && body.is_verified !== undefined
      ? body.is_verified === true || body.is_verified === 1
        ? 1
        : 0
      : existing.is_verified
        ? 0
        : 1;

  await env.DB.prepare('UPDATE experiences SET is_verified = ? WHERE id = ?')
    .bind(nextVerified, expId)
    .run();

  return jsonResponse({ ok: true, id: expId, is_verified: Boolean(nextVerified) });
}

async function handleHostBatchGenerateSlots(request: Request, env: Env): Promise<Response> {
  const body = (await request.json().catch(() => null)) as {
    experience_id?: string;
    start_date?: string;
    days?: number;
    capacity?: number;
    sessions?: Array<{ start_time: string; end_time: string }>;
  } | null;

  if (!body || !body.experience_id) {
    return errorResponse('experience_id is required', '请选择需要生成排期的体验项目', 400);
  }

  const exp = await env.DB.prepare('SELECT id, max_group_size FROM experiences WHERE id = ? LIMIT 1')
    .bind(body.experience_id)
    .first<{ id: string; max_group_size: number }>();

  if (!exp) {
    return errorResponse('Experience not found', '体验项目不存在', 404);
  }

  const startDate = body.start_date && /^\d{4}-\d{2}-\d{2}$/.test(body.start_date)
    ? body.start_date
    : todayIso();
  const days = Math.min(30, Math.max(1, Math.floor(Number(body.days || 14))));
  const capacity = Math.min(30, Math.max(1, Math.floor(Number(body.capacity || exp.max_group_size || 6))));
  const sessions =
    Array.isArray(body.sessions) && body.sessions.length > 0
      ? body.sessions
      : [
          { start_time: '10:00', end_time: '12:30' },
          { start_time: '14:30', end_time: '17:00' },
        ];

  const statements: D1PreparedStatement[] = [];
  for (let d = 0; d < days; d++) {
    const slotDate = addDaysIso(startDate, d);
    for (const s of sessions) {
      const slotId = generateId('slt');
      statements.push(
        env.DB.prepare(
          `INSERT INTO experience_slots (id, experience_id, slot_date, start_time, end_time, capacity, booked_count, status)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, 'open')
           ON CONFLICT(experience_id, slot_date, start_time) DO NOTHING`
        ).bind(slotId, exp.id, slotDate, s.start_time, s.end_time, capacity)
      );
    }
  }

  const results = await env.DB.batch(statements);
  const insertedCount = results.reduce((sum, r) => sum + (r.meta?.changes || 0), 0);

  return jsonResponse({
    ok: true,
    experience_id: exp.id,
    days,
    total_attempted: statements.length,
    inserted_count: insertedCount,
  });
}

async function handleGetCategories(env: Env): Promise<Response> {
  const sql = `
    SELECT
      c.slug,
      c.name_zh,
      c.name_en,
      c.icon_name,
      c.sort_order,
      c.created_at,
      (SELECT COUNT(*) FROM experiences e WHERE e.category = c.slug) AS experience_count
    FROM categories c
    ORDER BY c.sort_order ASC, c.created_at ASC
  `;
  const result = await env.DB.prepare(sql).all();
  return jsonResponse({ categories: result.results || [] });
}

async function handleHostCreateCategory(request: Request, env: Env): Promise<Response> {
  const body = (await request.json().catch(() => null)) as {
    slug?: string;
    name_zh?: string;
    name_en?: string;
    icon_name?: string;
    sort_order?: number;
  } | null;

  if (!body) {
    return errorResponse('Invalid JSON payload', '请求数据无效', 400);
  }

  const nameZh = String(body.name_zh || '').trim();
  const nameEn = String(body.name_en || '').trim();
  const iconName = String(body.icon_name || 'Sparkles').trim() || 'Sparkles';

  if (!nameZh || !nameEn) {
    return errorResponse(
      'Both Chinese and English category names are required.',
      '请填写完整的中英文非遗门类名称。',
      400
    );
  }

  const rawSlugInput = normalizeSlug(String(body.slug || nameEn), 40);

  let slug = rawSlugInput || `cat-${crypto.randomUUID().slice(0, 6)}`;

  const existing = await env.DB.prepare('SELECT slug FROM categories WHERE slug = ? LIMIT 1')
    .bind(slug)
    .first<{ slug: string }>();

  if (existing) {
    if (body.slug && String(body.slug).trim()) {
      return errorResponse(
        `Category slug "${slug}" already exists.`,
        `门类英文标识 "${slug}" 已存在，请更换。`,
        409
      );
    }
    slug = `${slug}-${crypto.randomUUID().slice(0, 4)}`;
  }

  let sortOrder: number;
  if (body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))) {
    sortOrder = Math.floor(Number(body.sort_order));
  } else {
    const maxRow = await env.DB.prepare(
      'SELECT COALESCE(MAX(sort_order), 0) AS max_sort FROM categories'
    ).first<{ max_sort: number }>();
    sortOrder = (maxRow?.max_sort ?? 0) + 10;
  }

  await env.DB.prepare(
    `INSERT INTO categories (slug, name_zh, name_en, icon_name, sort_order)
     VALUES (?1, ?2, ?3, ?4, ?5)`
  )
    .bind(slug, nameZh, nameEn, iconName, sortOrder)
    .run();

  return jsonResponse(
    {
      ok: true,
      category: {
        slug,
        name_zh: nameZh,
        name_en: nameEn,
        icon_name: iconName,
        sort_order: sortOrder,
        experience_count: 0,
      },
    },
    201
  );
}

async function handleHostDeleteCategory(slug: string, env: Env): Promise<Response> {
  const used = await env.DB.prepare(
    'SELECT COUNT(*) AS cnt FROM experiences WHERE category = ?'
  )
    .bind(slug)
    .first<{ cnt: number }>();

  if ((used?.cnt ?? 0) > 0) {
    return errorResponse(
      'Cannot delete a category that already has experiences assigned.',
      '该门类下已有非遗体验项目，暂不可删除。',
      409
    );
  }

  await env.DB.prepare('DELETE FROM categories WHERE slug = ?').bind(slug).run();
  return jsonResponse({ ok: true, slug });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();

    if (pathname.startsWith('/api/')) {
      try {
        if (pathname.startsWith('/api/host/')) {
          if (!env.HOST_ADMIN_TOKEN?.trim()) {
            return errorResponse('Admin access is not configured', '后台管理口令尚未配置', 503);
          }
          const provided = request.headers.get('Authorization') || '';
          const encoder = new TextEncoder();
          const expected = encoder.encode(`Bearer ${env.HOST_ADMIN_TOKEN.trim()}`);
          const actual = encoder.encode(provided.trim().replace(/^Bearer\s+/, 'Bearer '));
          if (actual.length !== expected.length || !crypto.subtle.timingSafeEqual(actual, expected)) {
            return errorResponse('Invalid admin token', '管理员口令无效', 401);
          }
          if (pathname === '/api/host/session' && method === 'GET') {
            return jsonResponse({ ok: true });
          }
        }
        if (pathname === '/api/applications' && method === 'POST') {
          const body = await request.json<Record<string, unknown>>().catch(() => null);
          const fields = ['name', 'craft_title', 'city', 'contact', 'bio'].map(key =>
            typeof body?.[key] === 'string' ? (body[key] as string).trim() : '');
          if (fields.slice(0, 4).some(value => !value) || fields.some(value => value.length > 4000)) {
            return jsonResponse({ error: 'Please check the required fields and keep each answer under 4,001 characters.' }, 400);
          }
          await env.DB.prepare('INSERT INTO host_applications (name, craft_title, city, contact, bio) VALUES (?, ?, ?, ?, ?)').bind(...fields).run();
          return jsonResponse({ ok: true }, 201);
        }
        if (pathname === '/api/host/applications' && method === 'GET') {
          const rows = await env.DB.prepare('SELECT * FROM host_applications ORDER BY id DESC').all();
          return jsonResponse({ applications: rows.results });
        }
        const application = pathname.match(/^\/api\/host\/applications\/(\d+)$/);
        if (application && method === 'PATCH') {
          const body = await request.json<{status?: string}>().catch(() => null);
          if (!body?.status || !['pending', 'approved', 'rejected'].includes(body.status)) {
            return jsonResponse({ error: 'Invalid application status' }, 400);
          }
          const result = await env.DB.prepare('UPDATE host_applications SET status = ? WHERE id = ?').bind(body.status, application[1]).run();
          return result.meta.changes ? jsonResponse({ ok: true }) : jsonResponse({ error: 'Application not found' }, 404);
        }
        if (method === 'GET' && pathname === '/api/health') {
          return jsonResponse({ ok: true, service: 'ichtrip-worker' });
        }

        if (method === 'GET' && pathname === '/api/categories') {
          return await handleGetCategories(env);
        }

        if (method === 'GET' && pathname === '/api/experiences') {
          return await handleGetExperiences(request, env);
        }

        const expDetailMatch = pathname.match(/^\/api\/experiences\/([^/]+)$/);
        if (method === 'GET' && expDetailMatch) {
          return await handleGetExperienceDetail(decodeURIComponent(expDetailMatch[1]), env);
        }

        if (method === 'POST' && pathname === '/api/bookings') {
          return await handleCreateBooking(request, env);
        }

        if (method === 'GET' && pathname === '/api/host/bookings') {
          return await handleHostGetBookings(request, env);
        }

        const bookingPatchMatch = pathname.match(/^\/api\/host\/bookings\/([^/]+)$/);
        if (method === 'PATCH' && bookingPatchMatch) {
          return await handleHostUpdateBookingStatus(
            decodeURIComponent(bookingPatchMatch[1]),
            request,
            env
          );
        }

        if (method === 'GET' && pathname === '/api/host/experiences') {
          return await handleHostGetExperiences(env);
        }

        if (method === 'POST' && pathname === '/api/host/experiences') {
          return await handleHostCreateExperience(request, env);
        }

        const expVerifyMatch = pathname.match(/^\/api\/host\/experiences\/([^/]+)\/verify$/);
        if (method === 'PATCH' && expVerifyMatch) {
          return await handleHostToggleExperienceVerify(
            decodeURIComponent(expVerifyMatch[1]),
            request,
            env
          );
        }

        if (method === 'POST' && pathname === '/api/host/slots/batch') {
          return await handleHostBatchGenerateSlots(request, env);
        }

        if (method === 'POST' && pathname === '/api/host/categories') {
          return await handleHostCreateCategory(request, env);
        }

        const categoryDeleteMatch = pathname.match(/^\/api\/host\/categories\/([^/]+)$/);
        if (method === 'DELETE' && categoryDeleteMatch) {
          return await handleHostDeleteCategory(decodeURIComponent(categoryDeleteMatch[1]), env);
        }

        return errorResponse('API endpoint not found', '接口不存在', 404);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Internal server error';
        return errorResponse(msg, `服务器内部错误：${msg}`, 500);
      }
    }

    // Fallback to Cloudflare Static Assets (SPA routing handled by assets config)
    return env.ASSETS.fetch(request);
  },
};
