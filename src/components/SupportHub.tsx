import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  HelpCircle,
  MessageSquare,
  Send,
  Ticket,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { KbArticle, SupportTicket, User } from '@/lib/types';

interface SupportHubProps {
  user: User | null;
  onRequireAuth: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function SupportHub({ user, onRequireAuth, onNotify }: SupportHubProps) {
  const [articles, setArticles] = useState<KbArticle[]>([]);
  const [kbQuery, setKbQuery] = useState('');
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');

  // Rule-based Automated Help Assistant
  const [assistantQ, setAssistantQ] = useState('');
  const [assistantHistory, setAssistantHistory] = useState<
    Array<{ role: 'user' | 'bot'; text: string; label?: string }>
  >([
    {
      role: 'bot',
      label: 'Rent Kr Automated Help Assistant (Rule-Based KB)',
      text: 'Ask about exchange rates, refunds, escrow deposits, live tracking consent, promo deals, verified reviews, or opening a support ticket.',
    },
  ]);

  // New ticket form
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<SupportTicket['category']>('booking');
  const [priority, setPriority] = useState<SupportTicket['priority']>('medium');
  const [linkedRef, setLinkedRef] = useState('');
  const [body, setBody] = useState('');

  const loadSupport = useCallback(async () => {
    try {
      const kb = await apiRequest<{ articles: KbArticle[] }>('/api/support/kb');
      setArticles(kb.articles);
    } catch {
      // ignore
    }
    if (user) {
      try {
        const res = await apiRequest<{ tickets: SupportTicket[] }>('/api/support/tickets');
        setTickets(res.tickets);
        setActiveTicketId((prev) => prev || res.tickets[0]?.id || null);
      } catch {
        setTickets([]);
      }
    } else {
      setTickets([]);
    }
  }, [user]);

  useEffect(() => {
    loadSupport();
  }, [loadSupport]);

  async function askAssistant(e: React.FormEvent) {
    e.preventDefault();
    const q = assistantQ.trim();
    if (!q) return;
    setAssistantQ('');
    setAssistantHistory((prev) => [...prev, { role: 'user', text: q }]);
    try {
      const res = await apiRequest<{ answer: string; assistantLabel: string }>('/api/support/assistant', {
        method: 'POST',
        body: JSON.stringify({ question: q }),
      });
      setAssistantHistory((prev) => [...prev, { role: 'bot', text: res.answer, label: res.assistantLabel }]);
    } catch (err) {
      setAssistantHistory((prev) => [...prev, { role: 'bot', text: (err as Error).message }]);
    }
  }

  async function createTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    try {
      const res = await apiRequest<{ ticket: SupportTicket }>('/api/support/tickets', {
        method: 'POST',
        body: JSON.stringify({ subject, category, priority, linkedRef: linkedRef.trim() || undefined, body }),
      });
      setSubject('');
      setLinkedRef('');
      setBody('');
      setTickets((prev) => [res.ticket, ...prev]);
      setActiveTicketId(res.ticket.id);
      onNotify(`Support ticket ${res.ticket.ticketNumber} created.`, 'success');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  }

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTicketId || !replyDraft.trim()) return;
    const text = replyDraft.trim();
    setReplyDraft('');
    try {
      const res = await apiRequest<{ ticket: SupportTicket }>(`/api/support/tickets/${activeTicketId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: text }),
      });
      setTickets((prev) => prev.map((t) => (t.id === res.ticket.id ? res.ticket : t)));
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  }

  const filteredKb = articles.filter((a) =>
    `${a.title} ${a.category} ${a.summary} ${a.keywords.join(' ')}`.toLowerCase().includes(kbQuery.toLowerCase())
  );
  const activeTicket = tickets.find((t) => t.id === activeTicketId) || null;

  return (
    <div className="rk-container py-8 space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
          Help Center &amp; Customer Support
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
          Knowledge Base, Automated Assistant &amp; Tickets
        </h1>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {/* Rule-Based Automated Help Assistant */}
        <div className="rk-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-sky-600" />
              Automated Help Assistant
            </h2>
            <span className="text-[11px] font-medium text-slate-500">Rule-Based KB</span>
          </div>
          <div className="h-64 overflow-y-auto space-y-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
            {assistantHistory.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                {m.label && <div className="text-[10px] text-slate-400 mb-0.5">{m.label}</div>}
                <div
                  className={`max-w-[88%] rounded-xl px-3 py-2 leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-sky-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={askAssistant} className="flex gap-2">
            <input
              value={assistantQ}
              onChange={(e) => setAssistantQ(e.target.value)}
              placeholder="Ask about FX rates, refunds, escrow, tracking, deals..."
              className="flex-1 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs"
            />
            <button type="submit" className="rk-btn-primary h-9 px-3.5 text-xs">
              <Send className="w-3.5 h-3.5" /> Ask
            </button>
          </form>
        </div>

        {/* Submit Support Ticket */}
        <form onSubmit={createTicket} className="rk-surface rounded-2xl p-5 space-y-3 text-xs">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Ticket className="w-4 h-4 text-sky-600" /> Open Support Ticket / Dispute
          </h2>
          <div>
            <label className="block font-semibold mb-1">Subject</label>
            <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Describe your issue concisely" className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-semibold mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as SupportTicket['category'])} className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2">
                <option value="booking">Booking</option>
                <option value="payment">Payment</option>
                <option value="refund">Refund</option>
                <option value="tracking">Tracking</option>
                <option value="dispute">Dispute</option>
                <option value="account">Account</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as SupportTicket['priority'])} className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Invoice / Ref</label>
              <input value={linkedRef} onChange={(e) => setLinkedRef(e.target.value.toUpperCase())} placeholder="RKR-..." className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono" />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Details</label>
            <textarea required rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Include dates, order numbers, and expected resolution..." className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3" />
          </div>
          <button type="submit" className="rk-btn-primary w-full text-xs">
            {user ? 'Submit Support Ticket' : 'Sign In to Submit Ticket'}
          </button>
        </form>
      </div>

      {/* Live Ticket Threads */}
      {user && (
        <div className="rk-surface rounded-2xl overflow-hidden grid lg:grid-cols-[280px_1fr] min-h-[260px]">
          <div className="border-r border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            <div className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50 dark:bg-slate-900/60">
              My Tickets ({tickets.length})
            </div>
            {tickets.length === 0 ? (
              <div className="p-4 text-xs text-slate-500">No support tickets yet.</div>
            ) : (
              tickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTicketId(t.id)}
                  className={`w-full text-left px-4 py-3 space-y-0.5 text-xs ${
                    activeTicketId === t.id ? 'bg-sky-50 dark:bg-sky-950/40' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex justify-between font-mono font-bold text-sky-700 dark:text-sky-400">
                    <span>{t.ticketNumber}</span>
                    <span className="uppercase text-[10px] text-slate-500">{t.status.replace('_', ' ')}</span>
                  </div>
                  <div className="font-semibold truncate">{t.subject}</div>
                </button>
              ))
            )}
          </div>
          <div className="p-4 flex flex-col justify-between gap-3">
            {activeTicket ? (
              <>
                <div className="space-y-3">
                  <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="text-sm font-bold flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-sky-600" /> {activeTicket.subject}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {activeTicket.ticketNumber} · {activeTicket.category} · Priority: {activeTicket.priority} · Status: {activeTicket.status}
                    </div>
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-2 text-xs">
                    {activeTicket.messages.map((m) => (
                      <div key={m.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        <div className="font-semibold text-[11px] text-slate-500 mb-0.5">
                          {m.senderName} ({m.senderRole}) · {new Date(m.createdAt).toLocaleString()}
                        </div>
                        <div>{m.body}</div>
                      </div>
                    ))}
                  </div>
                </div>
                <form onSubmit={sendReply} className="flex gap-2">
                  <input value={replyDraft} onChange={(e) => setReplyDraft(e.target.value)} placeholder="Write a reply..." className="flex-1 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs" />
                  <button type="submit" className="rk-btn-primary h-9 px-3.5 text-xs">Reply</button>
                </form>
              </>
            ) : (
              <div className="text-xs text-slate-500 my-auto text-center">Select a ticket to inspect its live conversation thread.</div>
            )}
          </div>
        </div>
      )}

      {/* Searchable Knowledge Base */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-sky-600" /> Knowledge Base &amp; Guides
          </h2>
          <input
            value={kbQuery}
            onChange={(e) => setKbQuery(e.target.value)}
            placeholder="Search help articles..."
            className="h-9 w-full sm:w-72 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs"
          />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredKb.map((art) => (
            <div key={art.id} className="rk-surface rounded-2xl p-4 space-y-2 text-xs">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                {art.category}
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{art.title}</h3>
              <p className="text-slate-600 dark:text-slate-400">{art.summary}</p>
              <ol className="list-decimal list-inside space-y-1 text-slate-500 dark:text-slate-400 pt-1">
                {art.steps.map((st, idx) => <li key={idx}>{st}</li>)}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
