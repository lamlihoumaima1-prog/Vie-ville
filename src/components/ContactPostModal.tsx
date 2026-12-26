import { useState } from 'react';
import {
  Check,
  Copy,
  Inbox,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { Language, LocalPost, UserProfileData } from '../types';
import {
  formatWhatsAppDigits,
  getPostContactCode,
  parseContactChannels,
} from '../utils/contactRelay';

export interface SendInquiryPayload {
  postId: string;
  postTitle: string;
  contactCode: string;
  recipientId: string;
  senderName: string;
  senderContact: string;
  preferredChannel: 'phone' | 'sms' | 'whatsapp' | 'email' | 'app';
  message: string;
  replyToInquiryId?: string;
}

interface ContactPostModalProps {
  post: LocalPost;
  lang: Language;
  isSignedIn: boolean;
  profile: UserProfileData | null;
  onOpenAccount: () => void;
  onSendInquiry: (payload: SendInquiryPayload) => Promise<boolean>;
  onClose: () => void;
}

export function ContactPostModal({
  post,
  lang,
  isSignedIn,
  profile,
  onOpenAccount,
  onSendInquiry,
  onClose,
}: ContactPostModalProps) {
  const isArabic = lang === 'ar';
  const dir = isArabic ? 'rtl' : 'ltr';
  const contactCode = getPostContactCode(post);
  const enabledChannels = parseContactChannels(post);

  const [preferredChannel, setPreferredChannel] = useState<
    'app' | 'phone' | 'sms' | 'whatsapp' | 'email'
  >('app');
  const [senderContact, setSenderContact] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(contactCode);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleChannelChange = (ch: 'app' | 'phone' | 'sms' | 'whatsapp' | 'email') => {
    setPreferredChannel(ch);
    setError('');
    if (ch === 'app') {
      return;
    }
    if (ch === 'email') {
      if (!senderContact.includes('@') && profile?.email) {
        setSenderContact(profile.email);
      }
    } else if ((!senderContact || senderContact.includes('@')) && profile?.phone) {
      setSenderContact(profile.phone);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      onOpenAccount();
      return;
    }
    const cleanContact = preferredChannel === 'app' ? 'IN_APP' : senderContact.trim();
    const cleanMsg = message.trim();
    if (preferredChannel !== 'app' && cleanContact.length < 3) {
      setError(
        lang === 'ar'
          ? 'أدخل رقم هاتفك أو بريدك الإلكتروني ليرد عليك صاحب المنشور، أو اختر «داخل التطبيق فقط»'
          : lang === 'en'
            ? 'Enter your phone number or email, or choose "In-app only"'
            : 'Indiquez votre téléphone/e-mail, ou choisissez « Dans l’app »'
      );
      return;
    }
    if (cleanMsg.length < 5) {
      setError(
        lang === 'ar'
          ? 'اكتب رسالة قصيرة (5 أحرف على الأقل)'
          : lang === 'en'
            ? 'Write a short message (at least 5 characters)'
            : 'Écrivez un court message (au moins 5 caractères)'
      );
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const ok = await onSendInquiry({
        postId: post.id,
        postTitle: (post.title || post.description || 'Annonce').slice(0, 120),
        contactCode,
        recipientId: post.authorId,
        senderName: (profile?.fullName?.trim() || 'Utilisateur').slice(0, 80),
        senderContact: cleanContact.slice(0, 120),
        preferredChannel,
        message: cleanMsg.slice(0, 1000),
      });
      if (ok) {
        setSent(true);
      } else {
        setError(
          lang === 'ar'
            ? 'تعذر إرسال الرسالة، حاول مرة أخرى.'
            : lang === 'en'
              ? 'Could not send message. Please try again.'
              : 'Impossible d’envoyer le message. Veuillez réessayer.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const waDigits = post.contactPhone ? formatWhatsAppDigits(post.contactPhone, post.country) : '';
  const cleanTel = post.contactPhone ? post.contactPhone.replace(/\s+/g, '') : '';
  const handoffText = encodeURIComponent(
    lang === 'ar'
      ? `[${contactCode}] بخصوص: ${post.title}\n${message.trim()}`
      : `[${contactCode}] ${post.title}\n${message.trim()}`
  );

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
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-indigo-700 to-blue-700 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold leading-tight truncate">
                {lang === 'ar'
                  ? 'ربط التواصل عبر التطبيق'
                  : lang === 'en'
                    ? 'Contact via App Relay'
                    : 'Mise en relation par code'}
              </h2>
              <p className="text-[11px] text-indigo-100 truncate">{post.title}</p>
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

        <div className="p-4 overflow-y-auto space-y-3">
          {/* Unique Relay Code Box */}
          <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between gap-2">
            <div>
              <span className="block text-[10.5px] font-bold text-indigo-800">
                {lang === 'ar'
                  ? 'كود التواصل الخاص بهذا المنشور'
                  : lang === 'en'
                    ? 'Listing contact code'
                    : 'Code de contact de cette annonce'}
              </span>
              <span className="block text-lg font-extrabold tracking-widest text-indigo-950 font-mono mt-0.5">
                {contactCode}
              </span>
            </div>
            <button
              type="button"
              onClick={copyCode}
              className="h-8 px-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              {codeCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>
                {codeCopied
                  ? lang === 'ar'
                    ? 'تم النسخ'
                    : 'Copié'
                  : lang === 'ar'
                    ? 'نسخ الكود'
                    : 'Copier'}
              </span>
            </button>
          </div>

          {sent ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-1.5">
                <p className="text-xs font-extrabold flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>
                    {lang === 'ar'
                      ? `تم إرسال طلبك بنجاح بالكود ${contactCode}`
                      : lang === 'en'
                        ? `Message sent with code ${contactCode}`
                        : `Message envoyé avec le code ${contactCode}`}
                  </span>
                </p>
                <p className="text-[11px] leading-relaxed text-emerald-800">
                  {preferredChannel === 'app'
                    ? lang === 'ar'
                      ? 'تم إرسال رسالتك دون مشاركة رقمك أو بريدك الإلكتروني. ستصلك إجابة صاحب المنشور داخل صندوق الرسائل في حسابك.'
                      : lang === 'en'
                        ? 'Your message was sent without sharing your phone or email. Replies will appear in your in-app inbox.'
                        : 'Votre message a été envoyé sans partager votre numéro ni votre e-mail. La réponse arrivera dans votre messagerie.'
                    : lang === 'ar'
                      ? 'وصلت رسالتك مباشرة إلى صندوق رسائل صاحب المنشور داخل التطبيق، وسيتمكن من الرد عليك عبر وسيلة التواصل التي أدخلتها.'
                      : lang === 'en'
                        ? 'Your message was delivered directly to the author’s in-app inbox with your reply contact details.'
                        : 'Votre message a bien été transmis dans la messagerie de l’auteur avec vos coordonnées.'}
                </p>
              </div>

              {preferredChannel !== 'app' &&
                (enabledChannels.has('whatsapp') ||
                  enabledChannels.has('sms') ||
                  enabledChannels.has('email')) && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-600">
                    {lang === 'ar'
                      ? 'يمكنك أيضاً إرسال نفس الرسالة مباشرة:'
                      : lang === 'en'
                        ? 'You can also forward directly via:'
                        : 'Vous pouvez aussi l’envoyer directement via :'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {enabledChannels.has('whatsapp') && waDigits.length >= 8 && (
                      <a
                        href={`https://wa.me/${waDigits}?text=${handoffText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                    {enabledChannels.has('sms') && cleanTel && (
                      <a
                        href={`sms:${cleanTel}?body=${handoffText}`}
                        className="h-8 px-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>SMS</span>
                      </a>
                    )}
                    {enabledChannels.has('email') && post.contactEmail && (
                      <a
                        href={`mailto:${post.contactEmail}?subject=${encodeURIComponent(
                          `[${contactCode}] ${post.title}`
                        )}&body=${handoffText}`}
                        className="h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Email</span>
                      </a>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full h-9 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'ar' ? 'إغلاق' : lang === 'en' ? 'Done' : 'Terminer'}
              </button>
            </div>
          ) : !isSignedIn ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-2.5">
              <p className="text-xs font-semibold text-amber-950">
                {lang === 'ar'
                  ? 'سجّل الدخول أولاً لإرسال رسالتك إلى صاحب المنشور عبر الكود بأمان.'
                  : lang === 'en'
                    ? 'Please sign in to send your inquiry safely via the contact code.'
                    : 'Connectez-vous pour envoyer votre message via le code en toute sécurité.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAccount();
                }}
                className="h-8 px-4 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'ar' ? 'تسجيل الدخول' : lang === 'en' ? 'Sign in' : 'Se connecter'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {lang === 'ar'
                  ? 'اكتب رسالتك واختر كيف تريد أن يرد عليك صاحب المنشور. تصل الرسالة مباشرة إلى حسابه دون كشف بياناته الخاصة.'
                  : lang === 'en'
                    ? 'Send your message and pick how you want to be reached. It arrives privately in the author’s inbox.'
                    : 'Envoyez votre message et indiquez comment être recontacté. Il arrive directement dans la messagerie de l’auteur.'}
              </p>

              {/* Preferred reply channel */}
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-700">
                  {lang === 'ar'
                    ? 'كيف تريد أن يرد عليك؟'
                    : lang === 'en'
                      ? 'How should they reply?'
                      : 'Comment souhaitez-vous être recontacté ?'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      {
                        id: 'app',
                        label:
                          lang === 'ar'
                            ? 'داخل التطبيق فقط'
                            : lang === 'en'
                              ? 'In-app only'
                              : 'Dans l’app',
                        icon: Inbox,
                      },
                      { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
                      { id: 'sms', label: 'SMS', icon: MessageSquare },
                      {
                        id: 'phone',
                        label: lang === 'ar' ? 'اتصال' : lang === 'en' ? 'Call' : 'Appel',
                        icon: Phone,
                      },
                      { id: 'email', label: 'Email', icon: Mail },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = preferredChannel === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleChannelChange(opt.id)}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          active
                            ? opt.id === 'app'
                              ? 'bg-emerald-700 text-white border-emerald-800'
                              : 'bg-indigo-700 text-white border-indigo-800'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {preferredChannel === 'app' ? (
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-2 text-[11px] text-emerald-900 leading-relaxed">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    {lang === 'ar'
                      ? 'لن تتم مشاركة رقم هاتفك أو بريدك الإلكتروني في هذه الرسالة. سيصلك الرد مباشرة في صندوق رسائل حسابك.'
                      : lang === 'en'
                        ? 'Your phone number and email will NOT be shared. Replies arrive privately in your account inbox.'
                        : 'Votre numéro et votre e-mail ne seront pas partagés. La réponse arrivera directement dans votre messagerie.'}
                  </span>
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-slate-700">
                    {preferredChannel === 'email'
                      ? lang === 'ar'
                        ? 'بريدك الإلكتروني'
                        : 'Your email'
                      : lang === 'ar'
                        ? 'رقم هاتفك / واتساب'
                        : lang === 'en'
                          ? 'Your phone / WhatsApp'
                          : 'Votre téléphone / WhatsApp'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={senderContact}
                    onChange={(e) => setSenderContact(e.target.value)}
                    maxLength={120}
                    placeholder={preferredChannel === 'email' ? 'nom@exemple.fr' : '+33 6 12 34 56 78'}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-700">
                  {lang === 'ar' ? 'رسالتك' : lang === 'en' ? 'Your message' : 'Votre message'}
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={1000}
                  placeholder={
                    lang === 'ar'
                      ? 'مرحباً، أرغب في الاستفسار عن هذا المنشور...'
                      : lang === 'en'
                        ? 'Hello, I am interested in this listing...'
                        : 'Bonjour, je suis intéressé par votre annonce...'
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-200 text-xs text-slate-900 outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              {error && <p className="text-[11px] font-semibold text-rose-600">{error}</p>}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {lang === 'ar' ? 'إلغاء' : lang === 'en' ? 'Cancel' : 'Annuler'}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-9 px-4 rounded-lg bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {submitting
                      ? lang === 'ar'
                        ? 'جاري الإرسال...'
                        : 'Envoi...'
                      : lang === 'ar'
                        ? 'إرسال عبر الكود'
                        : lang === 'en'
                          ? 'Send with code'
                          : 'Envoyer par code'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
