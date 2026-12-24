import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Inbox,
  Mail,
  Send,
  Trash2,
} from 'lucide-react';
import {
  HelpRequestItem,
  deleteHelpRequestFromFirebase,
  fetchHelpRequestsFromFirebase,
  saveHelpRequestToFirebase,
} from '../lib/firebase';

const ADMIN_EMAIL = 'dewansifat890@gmail.com';
const LOCAL_REQUESTS_KEY = 'khaam_help_requests_local_v1';

interface HelpCenterPageProps {
  userEmail?: string;
  userName?: string;
}

export const HelpCenterPage: React.FC<HelpCenterPageProps> = ({
  userEmail = '',
  userName = '',
}) => {
  const isAdmin = userEmail.trim().toLowerCase() === ADMIN_EMAIL;

  const [email, setEmail] = useState(userEmail);
  const [name, setName] = useState(userName);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  // Admin inbox state (loaded only for admin account)
  const [adminTab, setAdminTab] = useState<'form' | 'inbox'>('form');
  const [requests, setRequests] = useState<HelpRequestItem[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(false);

  useEffect(() => {
    if (userEmail && !email) setEmail(userEmail);
    if (userName && !name) setName(userName);
  }, [userEmail, userName, email, name]);

  const loadInbox = async () => {
    setLoadingInbox(true);
    try {
      const remote = await fetchHelpRequestsFromFirebase();
      let local: HelpRequestItem[] = [];
      try {
        const raw = window.localStorage.getItem(LOCAL_REQUESTS_KEY);
        local = raw ? (JSON.parse(raw) as HelpRequestItem[]) : [];
      } catch {
        local = [];
      }
      const bySig = new Map<string, HelpRequestItem>();
      [...remote, ...local].forEach((item) => {
        const sig = `${item.createdAtMs}|${item.email}|${item.message}`;
        if (!bySig.has(sig)) bySig.set(sig, item);
      });
      setRequests(
        Array.from(bySig.values()).sort(
          (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
        )
      );
    } finally {
      setLoadingInbox(false);
    }
  };

  useEffect(() => {
    if (isAdmin && adminTab === 'inbox') {
      void loadInbox();
    }
  }, [isAdmin, adminTab]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitted(false);

    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('দয়া করে আগে আপনার সঠিক Gmail ঠিকানা দিন।');
      return;
    }
    if (!trimmedMessage) {
      setError('কী সাহায্য প্রয়োজন তা বিস্তারিত লিখুন।');
      return;
    }

    setSubmitting(true);
    try {
      const res = await saveHelpRequestToFirebase(trimmedEmail, name, trimmedMessage);
      // Save local copy so sender/admin testing offline always sees it
      try {
        const raw = window.localStorage.getItem(LOCAL_REQUESTS_KEY);
        const existing = raw ? (JSON.parse(raw) as HelpRequestItem[]) : [];
        window.localStorage.setItem(
          LOCAL_REQUESTS_KEY,
          JSON.stringify([res.item, ...existing].slice(0, 50))
        );
      } catch {
        // ignore storage errors
      }
      setMessage('');
      setSubmitted(true);
    } catch {
      setError('বার্তা পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRequest = async (item: HelpRequestItem) => {
    setRequests((prev) => prev.filter((r) => r.id !== item.id));
    try {
      const raw = window.localStorage.getItem(LOCAL_REQUESTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as HelpRequestItem[];
        window.localStorage.setItem(
          LOCAL_REQUESTS_KEY,
          JSON.stringify(parsed.filter((r) => r.id !== item.id))
        );
      }
    } catch {
      // ignore
    }
    await deleteHelpRequestFromFirebase(item);
  };

  return (
    <main className="max-w-[660px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-2 text-[#8C5B42] font-sans-bn text-[13px] font-medium mb-1.5">
            <HelpCircle className="w-4 h-4" />
            <span>সাপোর্ট ও রিকোয়েস্ট</span>
          </div>
          <h1
            className="font-display-bn text-[#5B111A] leading-[1.2]"
            style={{ fontSize: 'clamp(1.85rem, 3.5vw, 2.5rem)' }}
          >
            হেল্প সেন্টার
          </h1>
        </div>

        {isAdmin && (
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F2E6D6] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setAdminTab('form')}
              className={`px-3 py-1.5 rounded-lg font-sans-bn text-[12.5px] font-semibold cursor-pointer ${
                adminTab === 'form' ? 'bg-white text-[#5B111A] shadow-sm' : 'text-[#6E4438]'
              }`}
            >
              ফর্ম
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('inbox')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-sans-bn text-[12.5px] font-semibold cursor-pointer ${
                adminTab === 'inbox' ? 'bg-white text-[#5B111A] shadow-sm' : 'text-[#6E4438]'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>অ্যাডমিন ইনবক্স</span>
            </button>
          </div>
        )}
      </div>

      {isAdmin && adminTab === 'inbox' ? (
        <section className="space-y-3">
          {loadingInbox ? (
            <p className="font-sans-bn text-[14px] text-[#7D4B3B] py-10 text-center">
              রিকোয়েস্টগুলো লোড হচ্ছে…
            </p>
          ) : requests.length === 0 ? (
            <div className="rounded-[22px] bg-[#FFFDF9] border border-dashed border-[#8C5B42]/28 p-10 text-center">
              <Inbox className="w-8 h-8 text-[#C88D2C] mx-auto mb-2 opacity-75" />
              <p className="font-sans-bn text-[14px] text-[#6E4438]">
                এখনো কোনো হেল্প রিকোয়েস্ট আসেনি।
              </p>
            </div>
          ) : (
            requests.map((item) => (
              <article
                key={item.id}
                className="rounded-[18px] bg-[#FFFDF9] border border-[#8C5B42]/18 p-4 sm:p-5 space-y-2.5 shadow-[0_8px_22px_-16px_rgba(92,24,28,0.2)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-serif-bn font-bold text-[15px] text-[#5B111A] truncate">
                      {item.name}
                    </p>
                    <p className="inline-flex items-center gap-1.5 font-sans-bn text-[13px] text-[#6A1019] font-medium break-all">
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.email}</span>
                    </p>
                    {item.createdAt && (
                      <p className="font-sans-bn text-[11.5px] text-[#8C5B42] mt-0.5">
                        {item.createdAt}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteRequest(item)}
                    aria-label="মুছে ফেলুন"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#8C4B42] hover:bg-[#FBEAE8] hover:text-[#9E1422] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="font-letter-bn text-[14.5px] leading-[1.75] text-[#3E1B16] whitespace-pre-wrap bg-[#FCF6EE] rounded-xl p-3.5 border border-[#8C5B42]/12">
                  {item.message}
                </p>
              </article>
            ))
          )}
        </section>
      ) : (
        <section className="rounded-[24px] bg-[#FFFDF9] border border-[#8C5B42]/18 p-5 sm:p-7 shadow-[0_18px_40px_-24px_rgba(92,24,28,0.25)]">
          <div className="rounded-2xl bg-[#FCF4E8] border border-[#C88D2C]/28 px-4 py-3 mb-5">
            <p className="font-sans-bn text-[13.5px] leading-[1.7] text-[#5B111A]">
              কোনো রিকোয়েস্ট বা সাহায্য প্রয়োজন হলে <strong>আগে আপনার Gmail ঠিকানা দিন</strong>, তারপর বিস্তারিত লিখে পাঠিয়ে দিন—আমাদের অ্যাডমিন টিম আপনার সমস্যা সমাধান করে দেবে।
            </p>
          </div>

          {submitted && (
            <div className="mb-4 rounded-xl bg-[#EAF4EE] border border-[#2D6A4F]/25 px-4 py-3 flex items-center gap-2.5 text-[#23533E] font-sans-bn text-[13.5px] font-medium">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>আপনার রিকোয়েস্টটি অ্যাডমিন পেজে পাঠানো হয়েছে! খুব শিগগিরই যোগাযোগ করা হবে।</span>
            </div>
          )}

          {error && (
            <p className="mb-4 rounded-xl bg-[#FBEAE8] px-4 py-2.5 text-[#9E1422] font-sans-bn text-[13px]">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-sans-bn text-[13px] font-semibold text-[#5B111A] mb-1.5">
                আপনার Gmail ঠিকানা *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@gmail.com"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#8C5B42]/24 font-sans-bn text-[14px] focus:outline-none focus:border-[#6A1019]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-sans-bn text-[13px] font-semibold text-[#5B111A]">
                  আপনার নাম
                </label>
                <span className="font-sans-bn text-[11.5px] text-[#8C5B42]">অপশনাল</span>
              </div>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="আপনার নাম লিখুন"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#8C5B42]/24 font-sans-bn text-[14px] focus:outline-none focus:border-[#6A1019]"
              />
            </div>

            <div>
              <label className="block font-sans-bn text-[13px] font-semibold text-[#5B111A] mb-1.5">
                আপনার রিকোয়েস্ট বা কমেন্ট বিস্তারিত লিখুন *
              </label>
              <textarea
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="কী ধরনের সাহায্য বা নতুন টেম্পলেট/কাজ প্রয়োজন, এখানে বিস্তারিত লিখুন…"
                required
                className="w-full px-3.5 py-3 rounded-xl bg-white border border-[#8C5B42]/24 font-letter-bn text-[14.5px] leading-[1.75] focus:outline-none focus:border-[#6A1019]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#6A1019] hover:bg-[#821823] text-[#FFF8F0] font-sans-bn text-[14.5px] font-semibold disabled:opacity-60 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'পাঠানো হচ্ছে…' : 'রিকোয়েস্ট পাঠিয়ে দিন'}</span>
            </button>
          </form>
        </section>
      )}
    </main>
  );
};
