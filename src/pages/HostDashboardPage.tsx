import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Eye,
  Layers,
  Lock,
  Plus,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { useI18n } from '../i18n/context';
import { DEFAULT_CATEGORIES } from '../i18n/translations';
import {
  batchGenerateHostSlots,
  createHostCategory,
  createHostExperience,
  deleteHostCategory,
  fetchCategories,
  fetchHostBookings,
  fetchHostExperiences,
  toggleHostExperienceVerify,
  updateHostBookingStatus,
} from '../lib/api';
import { AVAILABLE_CATEGORY_ICONS, getCategoryIcon } from '../lib/categoryIcons';
import { getVerificationBadgeInfo } from '../lib/verificationBadge';
import type { BookingRecord, CategoryItem, HostExperienceSummary } from '../types';

type TabKey = 'bookings' | 'slots' | 'create' | 'categories';

export function HostDashboardPage() {
  const { lang, t, formatPrice, formatBothPrices, pick } = useI18n();
  const [activeTab, setActiveTab] = useState<TabKey>('bookings');

  // Categories state
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);

  // Bookings state
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [experiences, setExperiences] = useState<HostExperienceSummary[]>([]);
  const [filterDate, setFilterDate] = useState('');
  const [filterExpId, setFilterExpId] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [loadingBookings, setLoadingBookings] = useState(true);

  // Batch slots state
  const [slotExpId, setSlotExpId] = useState('');
  const [slotStartDate, setSlotStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotDays, setSlotDays] = useState(14);
  const [slotCapacity, setSlotCapacity] = useState(6);
  const [amStart, setAmStart] = useState('10:00');
  const [amEnd, setAmEnd] = useState('12:30');
  const [pmStart, setPmStart] = useState('14:30');
  const [pmEnd, setPmEnd] = useState('17:00');
  const [slotMsg, setSlotMsg] = useState('');
  const [slotSubmitting, setSlotSubmitting] = useState(false);

  // Category creation state (shared by Categories tab & Quick Modal)
  const [catNameZh, setCatNameZh] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catIcon, setCatIcon] = useState('Sparkles');
  const [catSortOrder, setCatSortOrder] = useState('80');
  const [catSubmitting, setCatSubmitting] = useState(false);
  const [catMsg, setCatMsg] = useState('');
  const [catError, setCatError] = useState('');
  const [quickCatModalOpen, setQuickCatModalOpen] = useState(false);
  const [proofPreviewExp, setProofPreviewExp] = useState<HostExperienceSummary | null>(null);

  // Create experience state
  const [expForm, setExpForm] = useState({
    category: 'traditional-craftsmanship',
    destination_zh: '',
    destination_en: '',
    province_zh: '',
    province_en: '',
    title_zh: '',
    title_en: '',
    subtitle_zh: '',
    subtitle_en: '',
    description_zh: '',
    description_en: '',
    inheritor_name_zh: '',
    inheritor_name_en: '',
    inheritor_title_zh: '省级非物质文化遗产代表性传承人',
    inheritor_title_en: 'Provincial ICH Representative Inheritor',
    host_auth_type: 'official_inheritor' as 'official_inheritor' | 'local_artisan',
    heritage_level: 'provincial' as 'national' | 'provincial' | 'municipal' | 'none',
    heritage_project_name: '',
    certificate_no: '',
    certificate_proof_url: '',
    duration_hours: '3',
    max_group_size: '6',
    price_cny: '580',
    meeting_point_zh: '',
    meeting_point_en: '',
    cover_image: '',
  });
  const [createMsg, setCreateMsg] = useState<{ slug: string; title: string } | null>(null);
  const [createError, setCreateError] = useState('');
  const [creatingExp, setCreatingExp] = useState(false);

  const loadCategories = useCallback(async () => {
    const list = await fetchCategories().catch(() => []);
    if (list.length > 0) {
      setCategories(list);
      const maxSort = list.reduce((m, c) => Math.max(m, Number(c.sort_order) || 0), 0);
      setCatSortOrder(String(maxSort + 10));
    }
  }, []);

  const loadExperiences = useCallback(async () => {
    const list = await fetchHostExperiences().catch(() => []);
    setExperiences(list);
    if (list.length > 0 && !slotExpId) {
      setSlotExpId(list[0].id);
      setSlotCapacity(list[0].max_group_size || 6);
    }
  }, [slotExpId]);

  const loadBookings = useCallback(async () => {
    setLoadingBookings(true);
    try {
      const list = await fetchHostBookings({
        date: filterDate || undefined,
        experience_id: filterExpId || undefined,
        status: filterStatus,
      });
      setBookings(list);
    } finally {
      setLoadingBookings(false);
    }
  }, [filterDate, filterExpId, filterStatus]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadExperiences();
  }, [loadExperiences]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleStatusChange = async (
    bookingId: string,
    nextStatus: 'confirmed' | 'completed' | 'cancelled'
  ) => {
    await updateHostBookingStatus(bookingId, nextStatus);
    await loadBookings();
    await loadExperiences();
  };

  const handleToggleVerify = async (exp: HostExperienceSummary) => {
    await toggleHostExperienceVerify(exp.id, !exp.is_verified);
    await loadExperiences();
  };

  const handleBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotExpId) return;
    setSlotSubmitting(true);
    setSlotMsg('');
    try {
      const res = await batchGenerateHostSlots({
        experience_id: slotExpId,
        start_date: slotStartDate,
        days: slotDays,
        capacity: slotCapacity,
        sessions: [
          { start_time: amStart, end_time: amEnd },
          { start_time: pmStart, end_time: pmEnd },
        ],
      });
      setSlotMsg(
        lang === 'zh'
          ? `已处理 ${res.total_attempted} 个场次，其中新生成 ${res.inserted_count} 个排期库存。`
          : `Processed ${res.total_attempted} sessions (${res.inserted_count} newly created).`
      );
      await loadExperiences();
    } finally {
      setSlotSubmitting(false);
    }
  };

  const submitNewCategory = async (selectForExpForm: boolean) => {
    setCatSubmitting(true);
    setCatError('');
    setCatMsg('');
    try {
      const res = await createHostCategory({
        slug: catSlug.trim() || undefined,
        name_zh: catNameZh.trim(),
        name_en: catNameEn.trim(),
        icon_name: catIcon,
        sort_order: Number(catSortOrder) || undefined,
      });
      await loadCategories();
      setCatNameZh('');
      setCatNameEn('');
      setCatSlug('');
      setCatMsg(
        lang === 'zh'
          ? `已新增门类：${res.category.name_zh}（${res.category.slug}），首页筛选栏与发布下拉框已同步更新。`
          : `Added category "${res.category.name_en}" (${res.category.slug}). Synced with homepage & form.`
      );
      if (selectForExpForm) {
        setExpForm((prev) => ({ ...prev, category: res.category.slug }));
        setQuickCatModalOpen(false);
      }
    } catch (err) {
      const e2 = err as Error & { errorEn?: string };
      setCatError(lang === 'zh' ? e2.message : e2.errorEn || e2.message);
    } finally {
      setCatSubmitting(false);
    }
  };

  const handleDeleteCategory = async (slug: string) => {
    setCatError('');
    setCatMsg('');
    try {
      await deleteHostCategory(slug);
      await loadCategories();
      if (expForm.category === slug && categories.length > 0) {
        const fallback = categories.find((c) => c.slug !== slug);
        if (fallback) setExpForm((prev) => ({ ...prev, category: fallback.slug }));
      }
    } catch (err) {
      const e2 = err as Error & { errorEn?: string };
      setCatError(lang === 'zh' ? e2.message : e2.errorEn || e2.message);
    }
  };

  const handleCreateExp = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingExp(true);
    setCreateError('');
    setCreateMsg(null);
    try {
      const payload: Record<string, unknown> = {
        ...expForm,
        duration_hours: Number(expForm.duration_hours) || 3,
        max_group_size: Number(expForm.max_group_size) || 6,
        price_cny: Number(expForm.price_cny) || 580,
      };
      if (expForm.cover_image.trim()) {
        payload.images = [expForm.cover_image.trim()];
      }
      const res = await createHostExperience(payload);
      setCreateMsg({
        slug: res.slug,
        title: lang === 'zh' ? expForm.title_zh : expForm.title_en,
      });
      await loadExperiences();
      await loadCategories();
      setSlotExpId(res.id);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create experience');
    } finally {
      setCreatingExp(false);
    }
  };

  const statusBadge = (status: BookingRecord['status']) => {
    if (status === 'confirmed') {
      return (
        <span className="rounded-full bg-[#EEF4F3] px-2.5 py-1 text-[11px] font-semibold text-[#1F4E4A]">
          {t.statusConfirmed}
        </span>
      );
    }
    if (status === 'completed') {
      return (
        <span className="rounded-full bg-[#222222]/10 px-2.5 py-1 text-[11px] font-semibold text-[#222222]">
          {t.statusCompleted}
        </span>
      );
    }
    return (
      <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-[#A62C2B]">
        {t.statusCancelled}
      </span>
    );
  };

  const renderCategoryFormFields = (testIdPrefix: string) => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#222222]">
            {lang === 'zh' ? '门类中文名称 *' : 'Chinese Name *'}
          </label>
          <input
            type="text"
            required
            value={catNameZh}
            onChange={(e) => setCatNameZh(e.target.value)}
            placeholder={lang === 'zh' ? '例如：竹编与藤器' : 'e.g. 竹编与藤器'}
            data-testid={`${testIdPrefix}-name-zh`}
            className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2.5 text-sm outline-none focus:border-[#222222]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#222222]">
            {lang === 'zh' ? '门类英文名称 *' : 'English Name *'}
          </label>
          <input
            type="text"
            required
            value={catNameEn}
            onChange={(e) => setCatNameEn(e.target.value)}
            placeholder="e.g. Bamboo & Rattan"
            data-testid={`${testIdPrefix}-name-en`}
            className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2.5 text-sm outline-none focus:border-[#222222]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#222222]">
            {lang === 'zh' ? '英文标识 Slug（可选，自动生成）' : 'Slug (Optional, auto-generated)'}
          </label>
          <input
            type="text"
            value={catSlug}
            onChange={(e) => setCatSlug(e.target.value)}
            placeholder="e.g. bamboo-rattan"
            data-testid={`${testIdPrefix}-slug`}
            className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#222222]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#222222]">
            {lang === 'zh' ? '排序权重（越小越靠前）' : 'Sort Weight (Ascending)'}
          </label>
          <input
            type="number"
            value={catSortOrder}
            onChange={(e) => setCatSortOrder(e.target.value)}
            data-testid={`${testIdPrefix}-sort`}
            className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2.5 text-sm outline-none focus:border-[#222222]"
          />
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs font-semibold text-[#222222]">
          {lang === 'zh' ? '选择门类展示图标' : 'Choose Category Icon'}
        </label>
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {AVAILABLE_CATEGORY_ICONS.map((ic) => {
            const IconComp = getCategoryIcon(ic.name);
            const selected = catIcon === ic.name;
            return (
              <button
                key={ic.name}
                type="button"
                onClick={() => setCatIcon(ic.name)}
                data-testid={`${testIdPrefix}-icon-${ic.name}`}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-3 text-center transition-all ${
                  selected
                    ? 'border-[#A62C2B] bg-[#A62C2B]/[0.06] text-[#A62C2B] ring-1 ring-[#A62C2B]'
                    : 'border-[#EBEBEB] bg-white text-[#555555] hover:border-[#222222] hover:text-[#222222]'
                }`}
              >
                <IconComp className="h-5 w-5 shrink-0" />
                <span className="text-xs font-medium leading-tight">
                  {lang === 'zh' ? ic.label_zh : ic.label_en}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {catError && (
        <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#A62C2B]">
          {catError}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F7F7] text-[#222222]">
      <Navbar compact />

      <main className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-10">
        {/* Header */}
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-block rounded-full bg-[#1F4E4A] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
              ICH Trip Studio Console
            </span>
            <h1 className="font-editorial mt-2 text-2xl font-semibold text-[#222222] sm:text-3xl">
              {t.hostTitle}
            </h1>
            <p className="mt-1 text-sm text-[#717171]">{t.hostSubtitle}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { key: 'bookings' as const, label: t.hostTabBookings, icon: ClipboardList },
              { key: 'slots' as const, label: t.hostTabSlots, icon: CalendarPlus },
              { key: 'create' as const, label: t.hostTabCreate, icon: PlusCircle },
              {
                key: 'categories' as const,
                label: lang === 'zh' ? '非遗门类管理' : 'Categories',
                icon: Layers,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key);
                    setCatError('');
                  }}
                  data-testid={`host-tab-${tab.key}`}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[#222222] text-white shadow-sm'
                      : 'border border-[#DDDDDD] bg-white text-[#222222] hover:bg-[#F2F2F2]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: Bookings Ledger */}
        {activeTab === 'bookings' && (
          <section className="rounded-3xl border border-[#EBEBEB] bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#F0F0F0] pb-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="rounded-xl border border-[#DDDDDD] px-3 py-2 text-xs font-medium outline-none focus:border-[#222222]"
                />
                {filterDate && (
                  <button
                    type="button"
                    onClick={() => setFilterDate('')}
                    className="text-xs font-medium text-[#717171] underline"
                  >
                    {t.hostFilterAllDates}
                  </button>
                )}

                <select
                  value={filterExpId}
                  onChange={(e) => setFilterExpId(e.target.value)}
                  className="max-w-[220px] rounded-xl border border-[#DDDDDD] px-3 py-2 text-xs font-medium outline-none focus:border-[#222222]"
                >
                  <option value="">{t.hostFilterAllExp}</option>
                  {experiences.map((exp) => (
                    <option key={exp.id} value={exp.id}>
                      {pick(exp.title_zh, exp.title_en)}
                    </option>
                  ))}
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="rounded-xl border border-[#DDDDDD] px-3 py-2 text-xs font-medium outline-none focus:border-[#222222]"
                >
                  <option value="all">{t.hostFilterStatusAll}</option>
                  <option value="confirmed">{t.statusConfirmed}</option>
                  <option value="completed">{t.statusCompleted}</option>
                  <option value="cancelled">{t.statusCancelled}</option>
                </select>
              </div>

              <button
                type="button"
                onClick={loadBookings}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDDDDD] px-3 py-2 text-xs font-semibold text-[#222222] hover:bg-[#F7F7F7]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {lang === 'zh' ? '刷新订单' : 'Refresh'}
              </button>
            </div>

            {loadingBookings ? (
              <div className="py-12 text-center text-sm text-[#717171]">
                {lang === 'zh' ? '正在加载订单数据…' : 'Loading reservations…'}
              </div>
            ) : bookings.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#717171]">
                {lang === 'zh' ? '暂无符合筛选条件的预订订单。' : 'No bookings match the selected filters.'}
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#EBEBEB] text-xs font-semibold uppercase tracking-wider text-[#717171]">
                        <th className="pb-3 pr-4">{lang === 'zh' ? '核验码' : 'Ref'}</th>
                        <th className="pb-3 pr-4">{lang === 'zh' ? '体验项目' : 'Experience'}</th>
                        <th className="pb-3 pr-4">{lang === 'zh' ? '场次排期' : 'Session'}</th>
                        <th className="pb-3 pr-4">{lang === 'zh' ? '预订人信息' : 'Guest'}</th>
                        <th className="pb-3 pr-4">{lang === 'zh' ? '人数' : 'Pax'}</th>
                        <th className="pb-3 pr-4">{lang === 'zh' ? '金额' : 'Total'}</th>
                        <th className="pb-3 pr-4">{lang === 'zh' ? '状态' : 'Status'}</th>
                        <th className="pb-3 text-right">{lang === 'zh' ? '操作' : 'Action'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2F2F2]">
                      {bookings.map((b) => (
                        <tr key={b.id} className="align-top hover:bg-[#FAFAFA]">
                          <td className="py-3.5 pr-4 font-mono text-xs font-bold text-[#A62C2B]">
                            {b.booking_code}
                          </td>
                          <td className="max-w-[230px] py-3.5 pr-4">
                            <Link
                              to={`/experience/${b.experience_slug || b.experience_id}`}
                              className="font-semibold text-[#222222] hover:underline"
                            >
                              {pick(b.experience_title_zh, b.experience_title_en)}
                            </Link>
                            <div className="mt-0.5 text-xs text-[#717171]">
                              {pick(b.destination_zh || '', b.destination_en || '')}
                            </div>
                            {b.special_requests && (
                              <div className="mt-1 rounded-lg bg-[#F7F7F7] px-2 py-1 text-[11px] text-[#555555]">
                                {b.special_requests}
                              </div>
                            )}
                          </td>
                          <td className="whitespace-nowrap py-3.5 pr-4 text-xs">
                            <div className="font-semibold text-[#222222]">{b.slot_date}</div>
                            <div className="text-[#717171]">
                              {b.start_time} - {b.end_time}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 text-xs">
                            <div className="font-semibold text-[#222222]">{b.guest_name}</div>
                            <div className="text-[#717171]">{b.guest_contact}</div>
                          </td>
                          <td className="whitespace-nowrap py-3.5 pr-4 text-xs font-medium">
                            {b.total_guests} ({b.adults}A{b.children > 0 ? `+${b.children}C` : ''})
                          </td>
                          <td className="whitespace-nowrap py-3.5 pr-4 text-xs font-bold text-[#222222]">
                            {formatPrice(b.total_price_cny)}
                          </td>
                          <td className="whitespace-nowrap py-3.5 pr-4">{statusBadge(b.status)}</td>
                          <td className="whitespace-nowrap py-3.5 text-right text-xs">
                            {b.status === 'confirmed' && (
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(b.id, 'completed')}
                                  className="rounded-lg border border-[#DDDDDD] px-2.5 py-1 font-medium text-[#222222] hover:bg-[#F2F2F2]"
                                >
                                  {t.markCompleted}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(b.id, 'cancelled')}
                                  className="rounded-lg border border-red-200 px-2.5 py-1 font-medium text-[#A62C2B] hover:bg-red-50"
                                >
                                  {t.cancelBooking}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-3 lg:hidden">
                  {bookings.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-2xl border border-[#EBEBEB] bg-[#FAFAFA] p-4 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-[#A62C2B]">{b.booking_code}</span>
                        {statusBadge(b.status)}
                      </div>
                      <div className="text-sm font-semibold text-[#222222]">
                        {pick(b.experience_title_zh, b.experience_title_en)}
                      </div>
                      <div className="text-[#555555]">
                        {b.slot_date} · {b.start_time} - {b.end_time}
                      </div>
                      <div className="flex justify-between border-t border-[#EBEBEB] pt-2">
                        <span>
                          {b.guest_name} ({b.guest_contact})
                        </span>
                        <span className="font-bold text-[#222222]">
                          {formatBothPrices(b.total_price_cny)}
                        </span>
                      </div>
                      {b.special_requests && (
                        <div className="rounded-lg bg-white p-2 text-[#555555]">
                          {b.special_requests}
                        </div>
                      )}
                      {b.status === 'confirmed' && (
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleStatusChange(b.id, 'completed')}
                            className="flex-1 rounded-lg border border-[#DDDDDD] bg-white py-2 font-semibold"
                          >
                            {t.markCompleted}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(b.id, 'cancelled')}
                            className="flex-1 rounded-lg border border-red-200 bg-white py-2 font-semibold text-[#A62C2B]"
                          >
                            {t.cancelBooking}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {/* TAB 2: Batch Generate 14-Day Slots */}
        {activeTab === 'slots' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="rounded-3xl border border-[#EBEBEB] bg-white p-6 shadow-xs lg:col-span-6">
              <h2 className="font-editorial text-xl font-semibold text-[#222222]">
                {t.batchTitle}
              </h2>
              <p className="mt-1 text-xs text-[#717171]">{t.batchDesc}</p>

              <form onSubmit={handleBatchSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#222222]">
                    {t.batchSelectExp}
                  </label>
                  <select
                    value={slotExpId}
                    onChange={(e) => {
                      setSlotExpId(e.target.value);
                      const found = experiences.find((x) => x.id === e.target.value);
                      if (found) setSlotCapacity(found.max_group_size || 6);
                    }}
                    className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2.5 text-sm outline-none focus:border-[#222222]"
                  >
                    {experiences.map((exp) => (
                      <option key={exp.id} value={exp.id}>
                        {pick(exp.title_zh, exp.title_en)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#222222]">
                      {t.batchStartDate}
                    </label>
                    <input
                      type="date"
                      value={slotStartDate}
                      onChange={(e) => setSlotStartDate(e.target.value)}
                      className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#222222]">
                      {t.batchDays}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={slotDays}
                      onChange={(e) => setSlotDays(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#222222]">
                      {t.batchCapacity}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={slotCapacity}
                      onChange={(e) => setSlotCapacity(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2 text-sm outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-[#F7F7F7] p-3">
                    <div className="mb-1.5 text-xs font-semibold text-[#222222]">
                      {t.batchMorning}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={amStart}
                        onChange={(e) => setAmStart(e.target.value)}
                        className="w-full rounded-lg border border-[#DDDDDD] bg-white px-2.5 py-1.5 text-xs"
                      />
                      <span>-</span>
                      <input
                        type="text"
                        value={amEnd}
                        onChange={(e) => setAmEnd(e.target.value)}
                        className="w-full rounded-lg border border-[#DDDDDD] bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#F7F7F7] p-3">
                    <div className="mb-1.5 text-xs font-semibold text-[#222222]">
                      {t.batchAfternoon}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={pmStart}
                        onChange={(e) => setPmStart(e.target.value)}
                        className="w-full rounded-lg border border-[#DDDDDD] bg-white px-2.5 py-1.5 text-xs"
                      />
                      <span>-</span>
                      <input
                        type="text"
                        value={pmEnd}
                        onChange={(e) => setPmEnd(e.target.value)}
                        className="w-full rounded-lg border border-[#DDDDDD] bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {slotMsg && (
                  <div className="flex items-center gap-2 rounded-xl bg-[#EEF4F3] px-4 py-3 text-xs font-semibold text-[#1F4E4A]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    {slotMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={slotSubmitting}
                  data-testid="batch-slots-submit"
                  className="w-full rounded-xl bg-[#A62C2B] py-3 text-sm font-semibold text-white hover:bg-[#8C2221] disabled:opacity-60"
                >
                  {slotSubmitting ? '...' : t.batchSubmit}
                </button>
              </form>
            </section>

            <section className="rounded-3xl border border-[#EBEBEB] bg-white p-6 shadow-xs lg:col-span-6">
              <h2 className="font-editorial mb-4 text-xl font-semibold text-[#222222]">
                {lang === 'zh' ? '各非遗项目排期库存与资质核验' : 'Studio Inventory & Credential Verification'}
              </h2>
              <div className="space-y-3">
                {experiences.map((exp) => {
                  const badge = getVerificationBadgeInfo(exp, lang);
                  const verified = Boolean(exp.is_verified);
                  return (
                    <div
                      key={exp.id}
                      data-testid={`host-exp-row-${exp.id}`}
                      className="rounded-2xl border border-[#EBEBEB] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            to={`/experience/${exp.slug}`}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#222222] hover:text-[#A62C2B]"
                          >
                            <span className="truncate">{pick(exp.title_zh, exp.title_en)}</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </Link>
                          <div className="mt-0.5 text-xs text-[#717171]">
                            {pick(exp.destination_zh, exp.destination_en)} ·{' '}
                            {pick(exp.inheritor_name_zh, exp.inheritor_name_en)}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-xs font-bold text-[#1F4E4A]">
                            {exp.available_spots} {lang === 'zh' ? '余位' : 'spots'}
                          </div>
                          <div className="text-[11px] text-[#717171]">
                            {exp.upcoming_slot_count} {lang === 'zh' ? '场次' : 'slots'}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F2F2F2] pt-2.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            verified
                              ? badge.variant === 'official'
                                ? 'bg-amber-50 text-[#8C2221] border border-amber-200'
                                : 'bg-[#EEF4F3] text-[#1F4E4A]'
                              : 'bg-[#F2F2F2] text-[#717171]'
                          }`}
                        >
                          <ShieldCheck className="h-3 w-3" />
                          {badge.shortLabel}
                        </span>

                        <div className="flex items-center gap-2">
                          {(exp.certificate_proof_url || exp.certificate_no) && (
                            <button
                              type="button"
                              onClick={() => setProofPreviewExp(exp)}
                              data-testid={`view-proof-${exp.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#DDDDDD] px-2.5 py-1 text-[11px] font-semibold text-[#222222] hover:bg-[#F7F7F7]"
                            >
                              <Eye className="h-3 w-3" />
                              {lang === 'zh' ? '查看证明材料' : 'View Proof'}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleToggleVerify(exp)}
                            data-testid={`verify-toggle-${exp.id}`}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                              verified
                                ? 'border border-[#1F4E4A]/30 bg-[#EEF4F3] text-[#1F4E4A] hover:bg-[#1F4E4A] hover:text-white'
                                : 'bg-[#A62C2B] text-white hover:bg-[#8C2221]'
                            }`}
                          >
                            {verified
                              ? lang === 'zh'
                                ? '已认证 · 点击撤回'
                                : 'Verified · Revoke'
                              : lang === 'zh'
                                ? '未核验 · 点击认证'
                                : 'Pending · Approve'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: Add New Experience (with "+ 新建门类" quick button) */}
        {activeTab === 'create' && (
          <section className="rounded-3xl border border-[#EBEBEB] bg-white p-6 shadow-xs">
            <h2 className="font-editorial text-xl font-semibold text-[#222222]">
              {t.createExpTitle}
            </h2>

            {createMsg && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#EEF4F3] p-4 text-sm text-[#1F4E4A]">
                <span className="font-semibold">
                  {lang === 'zh'
                    ? `已发布：${createMsg.title}`
                    : `Published: ${createMsg.title}`}
                </span>
                <Link
                  to={`/experience/${createMsg.slug}`}
                  className="inline-flex items-center gap-1 rounded-full bg-[#1F4E4A] px-4 py-1.5 text-xs font-semibold text-white"
                >
                  {lang === 'zh' ? '前往体验详情页' : 'Open Experience Page'}
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            <form onSubmit={handleCreateExp} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold">
                    {lang === 'zh' ? '非遗门类' : 'Category'}
                  </label>
                  <button
                    type="button"
                    data-testid="quick-new-category-btn"
                    onClick={() => {
                      setCatError('');
                      setCatMsg('');
                      setQuickCatModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#EEF4F3] px-2.5 py-0.5 text-[11px] font-semibold text-[#1F4E4A] transition-colors hover:bg-[#1F4E4A] hover:text-white"
                  >
                    <Plus className="h-3 w-3" />
                    {lang === 'zh' ? '新建门类' : 'New Category'}
                  </button>
                </div>
                <div className="flex items-center gap-2.5">
                  <select
                    data-testid="create-exp-category-select"
                    value={expForm.category}
                    onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
                    className="flex-1 rounded-xl border border-[#DDDDDD] px-3 py-2.5 text-sm outline-none focus:border-[#222222]"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name_zh} / {c.name_en}
                      </option>
                    ))}
                  </select>
                  {(() => {
                    const selectedCat = categories.find((c) => c.slug === expForm.category);
                    const CatIcon = getCategoryIcon(selectedCat?.icon_name);
                    return (
                      <span
                        data-testid="create-exp-category-icon-preview"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] px-3 py-2.5 text-xs font-semibold text-[#A62C2B]"
                        title={selectedCat ? `${selectedCat.name_zh} / ${selectedCat.name_en}` : ''}
                      >
                        <CatIcon className="h-4 w-4" />
                        <span className="hidden sm:inline text-[#222222]">
                          {selectedCat
                            ? lang === 'zh'
                              ? selectedCat.name_zh
                              : selectedCat.name_en
                            : ''}
                        </span>
                      </span>
                    );
                  })()}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {lang === 'zh' ? '单人价格 (CNY ¥)' : 'Price per Guest (CNY)'}
                </label>
                <input
                  type="number"
                  required
                  value={expForm.price_cny}
                  onChange={(e) => setExpForm({ ...expForm, price_cny: e.target.value })}
                  className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {lang === 'zh' ? '体验主标题 (中文) *' : 'Title (ZH) *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="例如：云南建水紫陶拉坯与阴刻填泥体验"
                  value={expForm.title_zh}
                  onChange={(e) => setExpForm({ ...expForm, title_zh: e.target.value })}
                  className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {lang === 'zh' ? '体验主标题 (英文) *' : 'Title (EN) *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jianshui Purple Pottery Carving Workshop"
                  value={expForm.title_en}
                  onChange={(e) => setExpForm({ ...expForm, title_en: e.target.value })}
                  className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {lang === 'zh' ? '目的地城市 (中文) *' : 'Destination (ZH) *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="例如：云南建水"
                  value={expForm.destination_zh}
                  onChange={(e) => setExpForm({ ...expForm, destination_zh: e.target.value })}
                  className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {lang === 'zh' ? '目的地城市 (英文) *' : 'Destination (EN) *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jianshui, Yunnan"
                  value={expForm.destination_en}
                  onChange={(e) => setExpForm({ ...expForm, destination_en: e.target.value })}
                  className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {lang === 'zh' ? '非遗传承人姓名 (中文) *' : 'Inheritor Name (ZH) *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="例如：陈紫泥"
                  value={expForm.inheritor_name_zh}
                  onChange={(e) => setExpForm({ ...expForm, inheritor_name_zh: e.target.value })}
                  className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {lang === 'zh' ? '非遗传承人姓名 (英文) *' : 'Inheritor Name (EN) *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chen Zini"
                  value={expForm.inheritor_name_en}
                  onChange={(e) => setExpForm({ ...expForm, inheritor_name_en: e.target.value })}
                  className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {lang === 'zh' ? '体验时长 (小时)' : 'Duration (Hours)'}
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={expForm.duration_hours}
                  onChange={(e) => setExpForm({ ...expForm, duration_hours: e.target.value })}
                  className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {lang === 'zh' ? '每场最大接待人数' : 'Max Group Size'}
                </label>
                <input
                  type="number"
                  value={expForm.max_group_size}
                  onChange={(e) => setExpForm({ ...expForm, max_group_size: e.target.value })}
                  className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">
                  {lang === 'zh' ? '项目纪实简介 (中文)' : 'Description (ZH)'}
                </label>
                <textarea
                  rows={2}
                  value={expForm.description_zh}
                  onChange={(e) => setExpForm({ ...expForm, description_zh: e.target.value })}
                  placeholder="介绍非遗技艺源流与现场体验亮点…"
                  className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">
                  {lang === 'zh' ? '项目纪实简介 (英文)' : 'Description (EN)'}
                </label>
                <textarea
                  rows={2}
                  value={expForm.description_en}
                  onChange={(e) => setExpForm({ ...expForm, description_en: e.target.value })}
                  placeholder="Describe the heritage craft lineage and hands-on studio highlights…"
                  className="w-full rounded-xl border border-[#DDDDDD] px-3 py-2 text-sm"
                />
              </div>

              {/* Dual-Track Heritage Verification & Credentials */}
              <div className="sm:col-span-2 rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7]/80 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#A62C2B]" />
                    <h3 className="text-sm font-bold text-[#222222]">
                      {lang === 'zh' ? '非遗资质与传承认证' : 'Heritage Verification & Credentials'}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1F4E4A]">
                    <Lock className="h-3 w-3" />
                    {lang === 'zh'
                      ? '证书原件仅用于平台内部核验，不会对外公开展示'
                      : 'Certificate proof is for internal verification only and never shown publicly'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      {lang === 'zh' ? '达人身份类型' : 'Host Track'}
                    </label>
                    <select
                      data-testid="create-exp-auth-type"
                      value={expForm.host_auth_type}
                      onChange={(e) =>
                        setExpForm({
                          ...expForm,
                          host_auth_type: e.target.value as 'official_inheritor' | 'local_artisan',
                        })
                      }
                      className="w-full rounded-xl border border-[#DDDDDD] bg-white px-3 py-2.5 text-sm"
                    >
                      <option value="official_inheritor">
                        {lang === 'zh' ? '官方认证非遗传承人' : 'Official ICH Inheritor'}
                      </option>
                      <option value="local_artisan">
                        {lang === 'zh' ? '在地匠心主理人' : 'Local Craft Master'}
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      {lang === 'zh' ? '非遗保护级别' : 'Heritage Level'}
                    </label>
                    <select
                      data-testid="create-exp-heritage-level"
                      value={expForm.heritage_level}
                      onChange={(e) =>
                        setExpForm({
                          ...expForm,
                          heritage_level: e.target.value as
                            | 'national'
                            | 'provincial'
                            | 'municipal'
                            | 'none',
                        })
                      }
                      className="w-full rounded-xl border border-[#DDDDDD] bg-white px-3 py-2.5 text-sm"
                    >
                      <option value="national">{lang === 'zh' ? '国家级' : 'National'}</option>
                      <option value="provincial">{lang === 'zh' ? '省级' : 'Provincial'}</option>
                      <option value="municipal">{lang === 'zh' ? '市县级' : 'Municipal / County'}</option>
                      <option value="none">{lang === 'zh' ? '暂无官方级别' : 'None / Independent'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      {lang === 'zh' ? '非遗项目官方名称' : 'Official ICH Project Name'}
                    </label>
                    <input
                      type="text"
                      placeholder={lang === 'zh' ? '例如：建水紫陶烧制技艺' : 'e.g. Jianshui Purple Pottery'}
                      value={expForm.heritage_project_name}
                      onChange={(e) =>
                        setExpForm({ ...expForm, heritage_project_name: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#DDDDDD] bg-white px-3 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      {lang === 'zh' ? '传承人证书编号或公示文号（选填）' : 'Certificate / Notice No. (Optional)'}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. YN-ICH-2021-068"
                      value={expForm.certificate_no}
                      onChange={(e) => setExpForm({ ...expForm, certificate_no: e.target.value })}
                      className="w-full rounded-xl border border-[#DDDDDD] bg-white px-3 py-2.5 font-mono text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold">
                      {lang === 'zh'
                        ? '证书照片或工坊证明材料图片链接（选填）'
                        : 'Certificate Photo / Studio Proof Image URL (Optional)'}
                    </label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={expForm.certificate_proof_url}
                      onChange={(e) =>
                        setExpForm({ ...expForm, certificate_proof_url: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#DDDDDD] bg-white px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              {createError && (
                <div className="rounded-xl bg-red-50 px-3 py-2 text-xs text-[#A62C2B] sm:col-span-2">
                  {createError}
                </div>
              )}

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={creatingExp}
                  className="rounded-xl bg-[#A62C2B] px-6 py-3 text-sm font-semibold text-white hover:bg-[#8C2221] disabled:opacity-60"
                >
                  {creatingExp ? '...' : t.createExpSubmit}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* TAB 4: Categories Management */}
        {activeTab === 'categories' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Create Category Form */}
            <section className="rounded-3xl border border-[#EBEBEB] bg-white p-6 shadow-xs lg:col-span-6">
              <h2 className="font-editorial text-xl font-semibold text-[#222222]">
                {lang === 'zh' ? '新增非遗门类' : 'Add Heritage Category'}
              </h2>
              <p className="mt-1 text-xs text-[#717171]">
                {lang === 'zh'
                  ? '保存后将立即同步至首页顶部横向分类筛选栏与「发布新体验」下拉框。'
                  : 'New categories immediately appear in the homepage filter bar and experience creation form.'}
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitNewCategory(false);
                }}
                className="mt-5 space-y-5"
              >
                {renderCategoryFormFields('cat-tab')}

                {catMsg && (
                  <div
                    data-testid="cat-created-banner"
                    className="flex items-center gap-2 rounded-xl bg-[#EEF4F3] px-4 py-3 text-xs font-semibold text-[#1F4E4A]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{catMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={catSubmitting}
                  data-testid="cat-tab-submit"
                  className="w-full rounded-xl bg-[#A62C2B] py-3 text-sm font-semibold text-white hover:bg-[#8C2221] disabled:opacity-60"
                >
                  {catSubmitting
                    ? '...'
                    : lang === 'zh'
                      ? '保存非遗门类'
                      : 'Save Category'}
                </button>
              </form>
            </section>

            {/* Existing Categories Directory */}
            <section className="rounded-3xl border border-[#EBEBEB] bg-white p-6 shadow-xs lg:col-span-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-editorial text-xl font-semibold text-[#222222]">
                  {lang === 'zh'
                    ? `当前非遗门类（${categories.length}）`
                    : `Active Categories (${categories.length})`}
                </h2>
                <Link
                  to="/"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F4E4A] hover:underline"
                >
                  {lang === 'zh' ? '查看首页筛选栏' : 'Preview on Home'}
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="space-y-2.5">
                {categories.map((cat) => {
                  const Icon = getCategoryIcon(cat.icon_name);
                  const expCount = Number(cat.experience_count || 0);
                  return (
                    <div
                      key={cat.slug}
                      data-testid={`host-cat-item-${cat.slug}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#EBEBEB] bg-[#FAFAFA] px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#A62C2B] shadow-2xs border border-[#EBEBEB]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#222222]">
                            {cat.name_zh}{' '}
                            <span className="font-normal text-[#717171]">/ {cat.name_en}</span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#717171]">
                            <span className="font-mono">{cat.slug}</span>
                            <span>·</span>
                            <span>
                              {lang === 'zh' ? `权重 ${cat.sort_order}` : `Order ${cat.sort_order}`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-full bg-[#EEF4F3] px-2.5 py-0.5 text-[11px] font-semibold text-[#1F4E4A]">
                          {expCount} {lang === 'zh' ? '项体验' : 'exp'}
                        </span>
                        {expCount === 0 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat.slug)}
                            title={lang === 'zh' ? '删除空门类' : 'Delete empty category'}
                            className="rounded-lg p-1.5 text-[#717171] transition-colors hover:bg-red-50 hover:text-[#A62C2B]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Quick "+ 新建门类" Modal from Create Experience Form */}
      {quickCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#EBEBEB] pb-3.5">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[#222222]">
                  {lang === 'zh' ? '快捷新建非遗门类' : 'Quick Create Category'}
                </h3>
                <p className="mt-0.5 text-xs text-[#717171]">
                  {lang === 'zh'
                    ? '创建后将自动选中为当前体验门类，并同步展示于首页筛选栏。'
                    : 'Automatically selected for your new experience and synced to homepage.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickCatModalOpen(false)}
                className="rounded-full border border-[#EBEBEB] p-1.5 text-[#717171] hover:text-[#222222]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitNewCategory(true);
              }}
              className="mt-4 space-y-5"
            >
              {renderCategoryFormFields('cat-modal')}

              <div className="flex justify-end gap-2.5 border-t border-[#EBEBEB] pt-4">
                <button
                  type="button"
                  onClick={() => setQuickCatModalOpen(false)}
                  className="rounded-xl border border-[#DDDDDD] px-4 py-2.5 text-xs font-semibold text-[#222222] hover:bg-[#F7F7F7]"
                >
                  {lang === 'zh' ? '取消' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={catSubmitting}
                  data-testid="cat-modal-submit"
                  className="rounded-xl bg-[#A62C2B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#8C2221] disabled:opacity-60"
                >
                  {catSubmitting
                    ? '...'
                    : lang === 'zh'
                      ? '创建并选中门类'
                      : 'Create & Select'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Certificate Proof Preview Modal (Admin Only) */}
      {proofPreviewExp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#EBEBEB] pb-3.5">
              <div>
                <h3 className="font-editorial text-lg font-semibold text-[#222222]">
                  {lang === 'zh' ? '非遗资质证明材料（内部审核）' : 'Credential Proof (Internal Review)'}
                </h3>
                <p className="mt-0.5 text-xs text-[#717171]">
                  {pick(proofPreviewExp.title_zh, proofPreviewExp.title_en)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProofPreviewExp(null)}
                className="rounded-full border border-[#EBEBEB] p-1.5 text-[#717171] hover:text-[#222222]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-2xl bg-[#F7F7F7] p-3.5 space-y-1.5">
                <div>
                  <span className="text-[#717171]">{lang === 'zh' ? '非遗项目：' : 'Project: '}</span>
                  <span className="font-semibold text-[#222222]">
                    {proofPreviewExp.heritage_project_name || '-'}
                  </span>
                </div>
                <div>
                  <span className="text-[#717171]">{lang === 'zh' ? '证书编号：' : 'Certificate No.: '}</span>
                  <span className="font-mono font-semibold text-[#222222]">
                    {proofPreviewExp.certificate_no || '-'}
                  </span>
                </div>
              </div>

              {proofPreviewExp.certificate_proof_url && (
                <div className="overflow-hidden rounded-2xl border border-[#EBEBEB]">
                  <img
                    src={proofPreviewExp.certificate_proof_url}
                    alt="Certificate proof"
                    className="max-h-72 w-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
