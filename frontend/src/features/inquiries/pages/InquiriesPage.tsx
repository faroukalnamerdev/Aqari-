import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BuildingIcon,
  ExternalLinkIcon,
  MessageIcon,
  PublicFooter,
  PublicNavbar,
  RefreshIcon,
  SearchIcon,
  SendIcon,
} from '@shared/components';
import {
  formatMoney,
  getInitials,
  getStoredUserId,
  getStoredUserRole,
} from '@shared/services/apiClient';
import '@shared/styles/publicTokens.css';
import type { InquiryStatus } from '@shared/types';
import {
  fetchInquiries,
  fetchInquiryMessages,
  sendInquiryMessage,
  updateInquiryStatus,
} from '../services';
import type { InquiryConversation, InquiryMessage } from '../types';

const STATUS_META: Record<InquiryStatus, { label: string; cls: string }> = {
  NEW: { label: 'جديد', cls: 'new' },
  OPEN: { label: 'قيد المتابعة', cls: 'open' },
  SCHEDULED: { label: 'تمت المعاينة', cls: 'scheduled' },
  FOLLOW_UP: { label: 'متابعة', cls: 'open' },
  CLOSED: { label: 'مغلق', cls: 'closed' },
};

const QUICK_REPLIES = [
  'العقار متاح حالياً',
  'تحديد موعد معاينة',
  'إرسال الموقع والمخططات',
];

export function InquiriesPage(): React.ReactElement {
  const currentUserId = getStoredUserId();
  const currentUserRole = getStoredUserRole();

  const [conversations, setConversations] = useState<InquiryConversation[]>([]);
  const [total, setTotal] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<InquiryMessage[]>([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [draft, setDraft] = useState('');
  const [previewEmpty, setPreviewEmpty] = useState(false);

  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const res = await fetchInquiries({ search, status: statusFilter, limit: 50 });
      setConversations(res.items);
      setTotal(res.total);
      setSelectedId((prev) => {
        if (prev && res.items.some((i) => i.id === prev)) return prev;
        return res.items[0]?.id ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل قائمة الاستفسارات');
    } finally {
      setLoadingList(false);
    }
  }, [search, statusFilter]);

  const loadMessages = useCallback(async (inquiryId: string) => {
    setLoadingMessages(true);
    setError(null);
    try {
      const res = await fetchInquiryMessages(inquiryId);
      setMessages(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل سجل الرسائل');
      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (selectedId && !previewEmpty) {
      void loadMessages(selectedId);
    } else {
      setMessages([]);
    }
  }, [selectedId, previewEmpty, loadMessages]);

  const activeConversation = conversations.find((c) => c.id === selectedId) ?? null;

  const canChangeStatus =
    activeConversation &&
    (currentUserRole === 'ADMIN' ||
      (currentUserId &&
        (activeConversation.recipientId === currentUserId ||
          activeConversation.property?.ownerId === currentUserId)));

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !draft.trim()) return;
    setSending(true);
    setError(null);
    try {
      const msg = await sendInquiryMessage(activeConversation.id, draft.trim());
      setMessages((prev) => [...prev, msg]);
      setDraft('');
      await loadConversations();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال الرسالة');
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async (nextStatus: InquiryStatus) => {
    if (!activeConversation) return;
    setUpdatingStatus(true);
    setError(null);
    try {
      await updateInquiryStatus(activeConversation.id, nextStatus);
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConversation.id ? { ...c, status: nextStatus } : c)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث حالة الاستفسار');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const visibleConversations = previewEmpty ? [] : conversations;

  return (
    <div dir="rtl">
      <PublicNavbar />

      <main className="aq-pub-container" style={{ paddingTop: 26, paddingBottom: 32 }}>
        <div className="aq-sec-head" style={{ marginBottom: 18 }}>
          <div>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              إدارة الاستفسارات والرسائل
              <span className="aq-badge closed">{total}</span>
            </h2>
            <p>تابع استفسارات العملاء والمحادثات المرتبطة بالعقارات المنشورة بكل أمان.</p>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="aq-btn aq-btn-outline aq-btn-sm"
              onClick={() => void loadConversations()}
            >
              <RefreshIcon size={14} />
              تحديث
            </button>
            <button
              type="button"
              className="aq-btn aq-btn-outline aq-btn-sm"
              onClick={() => setPreviewEmpty((prev) => !prev)}
            >
              <MessageIcon size={14} />
              {previewEmpty ? 'إظهار المحادثات' : 'معاينة الحالة الفارغة'}
            </button>
          </div>
        </div>

        {error && (
          <div className="aq-banner error" role="alert" style={{ marginBottom: 14 }}>
            <span>{error}</span>
          </div>
        )}

        <div className="aq-inbox-layout">
          {/* Right column: Conversation List */}
          <aside className="aq-inbox-list-col" aria-label="قائمة المحادثات">
            <div className="aq-inbox-list-head">
              <div style={{ position: 'relative' }}>
                <span
                  style={{
                    position: 'absolute',
                    right: 11,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--aq-text-light)',
                    pointerEvents: 'none',
                    display: 'grid',
                  }}
                >
                  <SearchIcon size={15} />
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ابحث باسم المرسل أو العقار..."
                  style={{
                    width: '100%',
                    border: '1px solid var(--aq-border)',
                    borderRadius: 9,
                    padding: '8px 34px 8px 12px',
                    fontSize: 13,
                    background: 'var(--aq-surface-subtle)',
                    outline: 'none',
                  }}
                />
              </div>

              <div className="aq-tabs">
                {[
                  { id: 'ALL', label: 'الكل' },
                  { id: 'NEW', label: 'جديد' },
                  { id: 'OPEN', label: 'قيد المتابعة' },
                  { id: 'SCHEDULED', label: 'تمت المعاينة' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`aq-tab ${statusFilter === tab.id ? 'active' : ''}`}
                    onClick={() => setStatusFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="aq-inbox-items">
              {loadingList ? (
                <div className="aq-empty">جاري تحميل المحادثات...</div>
              ) : visibleConversations.length === 0 ? (
                <div className="aq-empty">
                  <MessageIcon size={28} />
                  <p style={{ margin: '8px 0 0' }}>لا توجد محادثات لعرضها حالياً.</p>
                </div>
              ) : (
                visibleConversations.map((conv) => {
                  const st = STATUS_META[conv.status] ?? STATUS_META.NEW;
                  const isActive = conv.id === selectedId;
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      className={`aq-conv-item ${isActive ? 'active' : ''}`}
                      onClick={() => setSelectedId(conv.id)}
                    >
                      <div className="aq-conv-thumb">
                        {conv.property?.imageUrl ? (
                          <img src={conv.property.imageUrl} alt={conv.property.title} />
                        ) : (
                          <BuildingIcon size={20} />
                        )}
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <strong style={{ fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            {(conv.unreadCount ?? 0) > 0 && (
                              <span
                                style={{
                                  width: 7,
                                  height: 7,
                                  borderRadius: 999,
                                  background: '#d97706',
                                }}
                              />
                            )}
                            {conv.clientName}
                          </strong>
                          <span style={{ fontSize: 11, color: 'var(--aq-text-light)' }}>
                            {new Date(conv.updatedAt).toLocaleDateString('en-CA')}
                          </span>
                        </div>

                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--aq-text-muted)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            margin: '3px 0 5px',
                          }}
                        >
                          {conv.property?.title || conv.message}
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className={`aq-badge ${st.cls}`} style={{ fontSize: 10.5, padding: '2px 8px' }}>
                            {st.label}
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--aq-text-light)' }}>
                            {conv.property?.city || ''}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Left column: Active Conversation */}
          <section className="aq-inbox-chat-col" aria-label="المحادثة النشطة">
            {previewEmpty || !activeConversation ? (
              <div className="aq-empty" style={{ margin: 'auto' }}>
                <MessageIcon size={40} />
                <p style={{ fontWeight: 700, color: 'var(--aq-text)', margin: '12px 0 6px' }}>
                  لا توجد محادثة محددة
                </p>
                <p style={{ margin: 0, fontSize: 13 }}>
                  اختر محادثة من القائمة اليمنى لعرض سجل الرسائل والرد على الاستفسار.
                </p>
              </div>
            ) : (
              <>
                <div className="aq-chat-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                    <span className="aq-chat-avatar">
                      {getInitials(activeConversation.clientName)}
                    </span>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 15 }}>{activeConversation.clientName}</strong>
                        <span
                          className={`aq-badge ${
                            (STATUS_META[activeConversation.status] ?? STATUS_META.NEW).cls
                          }`}
                        >
                          {(STATUS_META[activeConversation.status] ?? STATUS_META.NEW).label}
                        </span>
                      </div>
                      <span style={{ fontSize: 12, color: 'var(--aq-text-muted)' }}>
                        {activeConversation.clientPhone || activeConversation.clientEmail || '—'} •
                        تاريخ الاستفسار:{' '}
                        {new Date(activeConversation.createdAt).toLocaleDateString('en-CA')}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12.5, color: 'var(--aq-text-muted)' }}>الحالة:</span>
                    <select
                      aria-label="حالة الاستفسار"
                      value={activeConversation.status}
                      disabled={!canChangeStatus || updatingStatus}
                      onChange={(e) => void handleStatusChange(e.target.value as InquiryStatus)}
                      style={{
                        border: '1px solid var(--aq-border-strong)',
                        borderRadius: 8,
                        padding: '6px 10px',
                        fontSize: 12.5,
                        background: '#fff',
                      }}
                    >
                      {Object.entries(STATUS_META).map(([val, meta]) => (
                        <option key={val} value={val}>
                          {meta.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {activeConversation.property && (
                  <div className="aq-chat-prop-bar">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="aq-conv-thumb" style={{ width: 42, height: 42 }}>
                        {activeConversation.property.imageUrl ? (
                          <img
                            src={activeConversation.property.imageUrl}
                            alt={activeConversation.property.title}
                          />
                        ) : (
                          <BuildingIcon size={18} />
                        )}
                      </div>
                      <div>
                        <strong style={{ fontSize: 13.5, display: 'block' }}>
                          {activeConversation.property.title}
                        </strong>
                        <span style={{ fontSize: 12, color: 'var(--aq-text-muted)' }}>
                          {formatMoney(
                            activeConversation.property.price,
                            activeConversation.property.currency,
                          )}{' '}
                          • {activeConversation.property.city}
                        </span>
                      </div>
                    </div>

                    <Link
                      to={`/search?q=${encodeURIComponent(activeConversation.property.code)}`}
                      className="aq-btn aq-btn-outline aq-btn-sm"
                    >
                      <ExternalLinkIcon size={13} />
                      عرض العقار
                    </Link>
                  </div>
                )}

                <div className="aq-chat-messages">
                  {loadingMessages ? (
                    <div className="aq-empty">جاري تحميل الرسائل...</div>
                  ) : messages.length === 0 ? (
                    <div className="aq-msg-bubble incoming">
                      {activeConversation.message}
                      <span className="aq-msg-time">
                        {new Date(activeConversation.createdAt).toLocaleTimeString('ar-SA', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = Boolean(currentUserId && msg.senderId === currentUserId);
                      return (
                        <div
                          key={msg.id}
                          className={`aq-msg-bubble ${isMine ? 'outgoing' : 'incoming'}`}
                        >
                          <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.75, marginBottom: 3 }}>
                            {msg.sender?.fullName || (isMine ? 'أنت' : 'المرسل')}
                          </div>
                          {msg.body}
                          <span className="aq-msg-time">
                            {new Date(msg.createdAt).toLocaleTimeString('ar-SA', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                <form className="aq-chat-composer" onSubmit={handleSend}>
                  <div className="aq-quick-replies">
                    <span>ردود سريعة:</span>
                    {QUICK_REPLIES.map((qr) => (
                      <button
                        key={qr}
                        type="button"
                        className="aq-quick-chip"
                        onClick={() => setDraft((prev) => (prev ? `${prev} ${qr}` : qr))}
                      >
                        {qr}
                      </button>
                    ))}
                  </div>

                  <div className="aq-composer-row">
                    <textarea
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="اكتب ردك هنا..."
                    />
                    <button
                      type="submit"
                      className="aq-btn aq-btn-primary"
                      disabled={sending || !draft.trim()}
                    >
                      <SendIcon size={15} />
                      {sending ? 'جاري الإرسال...' : 'إرسال'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
