import { useState } from 'react';
import {
  CheckCheck,
  Inbox,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Reply,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { Language, PostInquiry } from '../types';
import { formatWhatsAppDigits } from '../utils/contactRelay';
import type { SendInquiryPayload } from './ContactPostModal';

interface InboxModalProps {
  lang: Language;
  country: string;
  senderName: string;
  received: PostInquiry[];
  sent: PostInquiry[];
  onMarkRead: (inquiryId: string) => Promise<void>;
  onDelete: (inquiryId: string) => Promise<void>;
  onReplyInquiry: (payload: SendInquiryPayload) => Promise<boolean>;
  onClose: () => void;
}

export function InboxModal({
  lang,
  country,
  senderName,
  received,
  sent,
  onMarkRead,
  onDelete,
  onReplyInquiry,
  onClose,
}: InboxModalProps) {
  const isArabic = lang === 'ar';
  const dir = isArabic ? 'rtl' : 'ltr';
  const [tab, setTab] = useState<'received' | 'sent'>('received');
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replySending, setReplySending] = useState(false);
  const [replyError, setReplyError] = useState('');
  const unreadCount = received.filter((r) => !r.read).length;

  const list = tab === 'received' ? received : sent;

  const handleSubmitReply = async (item: PostInquiry) => {
    const clean = replyText.trim();
    if (clean.length < 5) {
      setReplyError(
        lang === 'ar'
          ? 'اكتب رداً قصيراً (5 أحرف على الأقل)'
          : lang === 'en'
            ? 'Write a short reply (at least 5 characters)'
            : 'Écrivez une courte réponse (au moins 5 caractères)'
      );
      return;
    }
    setReplyError('');
    setReplySending(true);
    try {
      const ok = await onReplyInquiry({
        postId: item.postId,
        postTitle: item.postTitle.slice(0, 120),
        contactCode: item.contactCode,
        recipientId: item.senderId,
        senderName: (senderName.trim() || 'Utilisateur').slice(0, 80),
        senderContact: 'IN_APP',
        preferredChannel: 'app',
        message: clean.slice(0, 1000),
        replyToInquiryId: item.id,
      });
      if (ok) {
        if (!item.read) {
          await onMarkRead(item.id);
        }
        setReplyText('');
        setReplyingToId(null);
      } else {
        setReplyError(
          lang === 'ar'
            ? 'تعذر إرسال الرد، حاول مرة أخرى.'
            : lang === 'en'
              ? 'Could not send reply. Please try again.'
              : 'Impossible d’envoyer la réponse. Réessayez.'
        );
      }
    } finally {
      setReplySending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        dir={dir}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]"
      >
        {/* Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-indigo-700 to-blue-700 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Inbox className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold leading-tight truncate">
                {lang === 'ar'
                  ? 'صندوق رسائل الكود (الربط)'
                  : lang === 'en'
                    ? 'Contact Relay Inbox'
                    : 'Messagerie de mise en relation'}
              </h2>
              <p className="text-[11px] text-indigo-100 truncate">
                {lang === 'ar'
                  ? 'طلبات التواصل الواردة والمرسلة عبر كود المنشورات'
                  : lang === 'en'
                    ? 'Inquiries sent and received via listing contact codes'
                    : 'Demandes reçues et envoyées via les codes d’annonces'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'ar' ? 'إغلاق' : lang === 'en' ? 'Close' : 'Fermer'}
            className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="p-2 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setTab('received')}
            className={`flex-1 h-8 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'received'
                ? 'bg-indigo-700 text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>
              {lang === 'ar' ? 'الواردة' : lang === 'en' ? 'Received' : 'Reçus'} ({received.length})
            </span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('sent')}
            className={`flex-1 h-8 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'sent'
                ? 'bg-indigo-700 text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {lang === 'ar' ? 'المرسلة' : lang === 'en' ? 'Sent' : 'Envoyés'} ({sent.length})
            </span>
          </button>
        </div>

        {/* Messages list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {list.length === 0 ? (
            <div className="py-10 text-center text-slate-400 space-y-2">
              <Inbox className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-xs font-semibold">
                {tab === 'received'
                  ? lang === 'ar'
                    ? 'لا توجد رسائل واردة بعد.'
                    : lang === 'en'
                      ? 'No received inquiries yet.'
                      : 'Aucun message reçu pour le moment.'
                  : lang === 'ar'
                    ? 'لم ترسل أي رسالة بالكود بعد.'
                    : lang === 'en'
                      ? 'No sent inquiries yet.'
                      : 'Aucun message envoyé pour le moment.'}
              </p>
            </div>
          ) : (
            list.map((item) => {
              const isInAppOnly =
                item.senderContact === 'IN_APP' || item.preferredChannel === 'app';
              const isEmail = !isInAppOnly && item.senderContact.includes('@');
              const waDigits =
                isInAppOnly || isEmail ? '' : formatWhatsAppDigits(item.senderContact, country);
              const cleanTel =
                isInAppOnly || isEmail ? '' : item.senderContact.replace(/\s+/g, '');
              const replyGreeting = encodeURIComponent(
                lang === 'ar'
                  ? `رد بخصوص [${item.contactCode}] ${item.postTitle}`
                  : `Réponse [${item.contactCode}] ${item.postTitle}`
              );
              const isReplyingHere = replyingToId === item.id;

              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3 space-y-2 ${
                    tab === 'received' && !item.read
                      ? 'border-indigo-300 bg-indigo-50/50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-extrabold font-mono">
                          {item.contactCode}
                        </span>
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {item.postTitle}
                        </span>
                        {item.replyToInquiryId && (
                          <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 text-[9.5px] font-bold">
                            {lang === 'ar' ? 'رد' : lang === 'en' ? 'Reply' : 'Réponse'}
                          </span>
                        )}
                        {tab === 'received' && !item.read && (
                          <span className="px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 text-[9.5px] font-extrabold">
                            {lang === 'ar' ? 'جديد' : lang === 'en' ? 'New' : 'Nouveau'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-1">
                        <span className="font-semibold text-slate-700">{item.senderName}</span>
                        <span>·</span>
                        {isInAppOnly ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold">
                            <ShieldCheck className="w-3 h-3 shrink-0" />
                            <span>
                              {lang === 'ar'
                                ? 'داخل التطبيق فقط'
                                : lang === 'en'
                                  ? 'In-app only'
                                  : 'Dans l’app uniquement'}
                            </span>
                          </span>
                        ) : (
                          <span dir="ltr" className="font-mono">
                            {item.senderContact}
                          </span>
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={lang === 'ar' ? 'حذف' : lang === 'en' ? 'Delete' : 'Supprimer'}
                      className="w-7 h-7 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-800 bg-slate-50 border border-slate-100 rounded-lg p-2 whitespace-pre-wrap leading-relaxed">
                    {item.message}
                  </p>

                  {tab === 'received' && (
                    <div className="space-y-2 pt-0.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setReplyError('');
                              setReplyText('');
                              setReplyingToId(isReplyingHere ? null : item.id);
                            }}
                            className={`h-7 px-2.5 rounded-md text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              isReplyingHere
                                ? 'bg-slate-200 text-slate-800'
                                : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                            }`}
                          >
                            <Reply className="w-3 h-3" />
                            <span>
                              {lang === 'ar'
                                ? 'رد داخل التطبيق'
                                : lang === 'en'
                                  ? 'Reply in app'
                                  : 'Répondre ici'}
                            </span>
                          </button>

                          {!isInAppOnly &&
                            (isEmail ? (
                              <a
                                href={`mailto:${item.senderContact}?subject=${encodeURIComponent(
                                  `[${item.contactCode}] ${item.postTitle}`
                                )}`}
                                className="h-7 px-2.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[10.5px] font-bold inline-flex items-center gap-1"
                              >
                                <Mail className="w-3 h-3" />
                                <span>{lang === 'ar' ? 'رد بالإيميل' : 'Email'}</span>
                              </a>
                            ) : (
                              <>
                                {waDigits.length >= 8 && (
                                  <a
                                    href={`https://wa.me/${waDigits}?text=${replyGreeting}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="h-7 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold inline-flex items-center gap-1"
                                  >
                                    <MessageCircle className="w-3 h-3" />
                                    <span>WhatsApp</span>
                                  </a>
                                )}
                                <a
                                  href={`sms:${cleanTel}?body=${replyGreeting}`}
                                  className="h-7 px-2.5 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-[10.5px] font-bold inline-flex items-center gap-1"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  <span>SMS</span>
                                </a>
                                <a
                                  href={`tel:${cleanTel}`}
                                  className="h-7 px-2.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-[10.5px] font-bold inline-flex items-center gap-1"
                                >
                                  <Phone className="w-3 h-3" />
                                  <span>{lang === 'ar' ? 'اتصال' : 'Appel'}</span>
                                </a>
                              </>
                            ))}
                        </div>

                        {!item.read && (
                          <button
                            type="button"
                            onClick={() => onMarkRead(item.id)}
                            className="h-7 px-2 rounded-md text-[10.5px] font-bold text-indigo-700 hover:bg-indigo-100 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            <span>
                              {lang === 'ar' ? 'تمت القراءة' : lang === 'en' ? 'Mark read' : 'Lu'}
                            </span>
                          </button>
                        )}
                      </div>

                      {isReplyingHere && (
                        <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200 space-y-2">
                          <textarea
                            rows={2}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            maxLength={1000}
                            placeholder={
                              lang === 'ar'
                                ? 'اكتب ردك هنا (يبقى رقمك وبريدك مخفيين)...'
                                : lang === 'en'
                                  ? 'Write your private reply (your phone/email stay hidden)...'
                                  : 'Écrivez votre réponse privée (numéro et e-mail cachés)...'
                            }
                            className="w-full p-2 rounded-lg border border-emerald-200 bg-white text-xs text-slate-900 outline-none focus:border-emerald-500 resize-none"
                          />
                          {replyError && (
                            <p className="text-[11px] font-semibold text-rose-600">{replyError}</p>
                          )}
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingToId(null);
                                setReplyError('');
                              }}
                              className="h-7 px-2.5 rounded-md text-[11px] font-semibold text-slate-600 hover:bg-white cursor-pointer"
                            >
                              {lang === 'ar' ? 'إلغاء' : lang === 'en' ? 'Cancel' : 'Annuler'}
                            </button>
                            <button
                              type="button"
                              disabled={replySending}
                              onClick={() => handleSubmitReply(item)}
                              className="h-7 px-3 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              <span>
                                {replySending
                                  ? lang === 'ar'
                                    ? 'جاري الإرسال...'
                                    : 'Envoi...'
                                  : lang === 'ar'
                                    ? 'إرسال الرد'
                                    : lang === 'en'
                                      ? 'Send reply'
                                      : 'Envoyer'}
                              </span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
