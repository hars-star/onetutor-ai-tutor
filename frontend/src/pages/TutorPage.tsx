import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookmarkPlus,
  Bot,
  ExternalLink,
  Globe,
  HelpCircle,
  Lightbulb,
  ListChecks,
  MessageSquarePlus,
  Search,
  Send,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api';
import {
  Conversation,
  Difficulty,
  Language,
  LearningResource,
  Subject,
  TutorActionType,
  TutorMessage,
} from '../types';
import { TutorPersonality } from '../types/learningOS';
import { useAuth } from '../context/AuthContext';
import { useLearningOS } from '../context/LearningOSContext';
import { useToast } from '../context/ToastContext';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { RichTutorContent } from '../components/tutor/RichTutorContent';

const PERSONALITIES: Array<{
  id: TutorPersonality;
  label: string;
  desc: string;
}> = [
  { id: 'PATIENT_TEACHER', label: 'Patient Teacher', desc: 'Calm, encouraging step-by-step guidance' },
  { id: 'EXAM_COACH', label: 'Exam Coach', desc: 'High-yield strategies & mistake traps' },
  { id: 'CONCEPT_EXPLORER', label: 'Concept Explorer', desc: 'Deep mental models & analogies' },
  { id: 'SOCRATIC_MENTOR', label: 'Socratic Mentor', desc: 'Guiding questions to unlock insight' },
];

export function TutorPage() {
  const { user } = useAuth();
  const { addNote, addXp } = useLearningOS();
  const { notify } = useToast();
  const [searchParams] = useSearchParams();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [detectedGaps, setDetectedGaps] = useState<string[]>([]);
  const [suggestedNextStep, setSuggestedNextStep] = useState<string>('');
  const [followUpPrompts, setFollowUpPrompts] = useState<string[]>([]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [language, setLanguage] = useState<Language>(
    user?.profile?.preferredLanguage ?? 'ENGLISH'
  );
  const [grade, setGrade] = useState<string>(user?.profile?.grade ?? 'Grade 9');
  const [difficulty, setDifficulty] = useState<Difficulty>('FOUNDATIONAL');
  const [personality, setPersonality] = useState<TutorPersonality>('PATIENT_TEACHER');

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const [showResearch, setShowResearch] = useState(false);
  const [researchQuery, setResearchQuery] = useState('');
  const [searchingResearch, setSearchingResearch] = useState(false);
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [attachedResourceIds, setAttachedResourceIds] = useState<string[]>([]);
  const [showDiagram, setShowDiagram] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    async function init() {
      try {
        const [subData, convData, resData] = await Promise.all([
          apiRequest<{ subjects: Subject[] }>('/subjects'),
          apiRequest<{ conversations: Conversation[] }>('/tutor/conversations'),
          apiRequest<{ resources: LearningResource[] }>('/research/history'),
        ]);
        setSubjects(subData.subjects);
        setConversations(convData.conversations);
        setResources(resData.resources);

        const paramSubject = searchParams.get('subjectId');
        const paramTopic = searchParams.get('topicId');
        const paramPrompt = searchParams.get('prompt');

        if (paramSubject) {
          setSelectedSubjectId(paramSubject);
          const foundSub = subData.subjects.find((s) => s.id === paramSubject);
          if (paramTopic) {
            setSelectedTopicId(paramTopic);
          } else if (foundSub?.topics[0]) {
            setSelectedTopicId(foundSub.topics[0].id);
          }
        } else if (subData.subjects[0]) {
          setSelectedSubjectId(subData.subjects[0].id);
          if (subData.subjects[0].topics[0]) {
            setSelectedTopicId(subData.subjects[0].topics[0].id);
          }
        }

        if (paramPrompt) {
          setInput(paramPrompt);
        } else if (!paramTopic && convData.conversations[0]) {
          await openConversation(convData.conversations[0].id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to initialize AI Tutor');
      }
    }
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentSubject = subjects.find((s) => s.id === selectedSubjectId);
  const availableTopics = currentSubject?.topics ?? [];
  const currentTopic = availableTopics.find((t) => t.id === selectedTopicId);

  const handleSubjectChange = (subId: string) => {
    setSelectedSubjectId(subId);
    const sub = subjects.find((s) => s.id === subId);
    setSelectedTopicId(sub?.topics[0]?.id ?? '');
  };

  const openConversation = async (id: string) => {
    try {
      const data = await apiRequest<{ conversation: Conversation }>(
        `/tutor/conversations/${id}`
      );
      const conv = data.conversation;
      setActiveConversationId(conv.id);
      setMessages(conv.messages ?? []);
      setDetectedGaps(conv.detectedGaps ?? []);
      setLanguage(conv.language);
      setGrade(conv.grade);
      setDifficulty(conv.difficulty);
      if (conv.subjectId) setSelectedSubjectId(conv.subjectId);
      if (conv.topicId) setSelectedTopicId(conv.topicId);

      const lastAssistant = [...(conv.messages ?? [])]
        .reverse()
        .find((m) => m.sender === 'ASSISTANT');
      setSuggestedNextStep(lastAssistant?.metadata?.suggestedNextStep ?? '');
      setFollowUpPrompts(lastAssistant?.metadata?.followUpPrompts ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open conversation');
    }
  };

  const startNewSession = () => {
    setActiveConversationId(null);
    setMessages([]);
    setDetectedGaps([]);
    setSuggestedNextStep('');
    setFollowUpPrompts([]);
    setError('');
  };

  const deleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await apiRequest(`/tutor/conversations/${id}`, { method: 'DELETE' });
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeConversationId === id) startNewSession();
  };

  const sendMessage = async (text: string, actionType: TutorActionType = 'ASK') => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setError('');
    setSending(true);
    if (actionType === 'ASK' || actionType === 'FOLLOW_UP') {
      setInput('');
    }

    try {
      const data = await apiRequest<{
        conversationId: string;
        detectedGaps: string[];
        userMessage: TutorMessage;
        assistantMessage: TutorMessage;
        suggestedNextStep: string;
        followUpPrompts: string[];
      }>('/tutor/message', {
        method: 'POST',
        body: JSON.stringify({
          conversationId: activeConversationId ?? undefined,
          subjectId: selectedSubjectId || undefined,
          topicId: selectedTopicId || undefined,
          language,
          grade,
          difficulty,
          actionType,
          personality,
          message: trimmed,
          resourceIds: attachedResourceIds,
        }),
      });

      setActiveConversationId(data.conversationId);
      setMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
      setDetectedGaps(data.detectedGaps);
      setSuggestedNextStep(data.suggestedNextStep);
      setFollowUpPrompts(data.followUpPrompts);
      addXp(15);

      const convList = await apiRequest<{ conversations: Conversation[] }>(
        '/tutor/conversations'
      );
      setConversations(convList.conversations);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message');
    } finally {
      setSending(false);
    }
  };

  const handleSaveToNotes = (msg: TutorMessage) => {
    addNote({
      title: `${currentTopic?.title || currentSubject?.name || 'Tutor Insight'} — Study Note`,
      subjectName: currentSubject?.name || 'General',
      tags: ['AI Tutor', personality.replace('_', ' ')],
      content: msg.content,
      source: 'AI_TUTOR',
    });
    notify('Saved to Notes', 'Tutor explanation added to your Notes workspace (+20 XP).', 'success');
  };

  const handleOlostepSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = researchQuery.trim() || currentTopic?.title || '';
    if (!q) return;
    setError('');
    setSearchingResearch(true);
    try {
      const data = await apiRequest<{ resources: LearningResource[] }>('/research/search', {
        method: 'POST',
        body: JSON.stringify({
          query: q,
          subjectId: selectedSubjectId || undefined,
          topicId: selectedTopicId || undefined,
          limit: 3,
        }),
      });
      setResources((prev) => [...data.resources, ...prev]);
      const newIds = data.resources.map((r) => r.id);
      setAttachedResourceIds((prev) => Array.from(new Set([...prev, ...newIds])).slice(0, 5));
      setResearchQuery('');
      notify('Olostep Sources Attached', `Grounded tutor with ${data.resources.length} references.`, 'success');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Olostep search unavailable');
    } finally {
      setSearchingResearch(false);
    }
  };

  const toggleAttachResource = (id: string) => {
    setAttachedResourceIds((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id].slice(0, 5)
    );
  };

  return (
    <div className="grid h-[calc(100vh-8rem)] min-h-[640px] gap-4 lg:grid-cols-12">
      {/* Left Session History Sidebar */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
        <div className="border-b border-slate-100 p-4 dark:border-slate-800">
          <Button onClick={startNewSession} className="w-full" size="sm">
            <MessageSquarePlus className="h-4 w-4" /> New Tutor Session
          </Button>
        </div>

        <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
          {conversations.length === 0 ? (
            <p className="p-4 text-center text-xs text-slate-500">
              Start a session to save conversations in PostgreSQL.
            </p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                onClick={() => openConversation(conv.id)}
                className={`group flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-3 transition ${
                  activeConversationId === conv.id
                    ? 'border-blue-300 bg-blue-50/70 dark:border-blue-700 dark:bg-blue-950/40'
                    : 'border-transparent hover:border-slate-200 hover:bg-slate-50 dark:hover:border-slate-800 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                    {conv.title}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                    <span>{conv.subject?.name ?? 'General'}</span>
                    <span>·</span>
                    <span>{conv.language}</span>
                  </div>
                </div>
                <button
                  onClick={(e) => deleteConversation(conv.id, e)}
                  className="rounded p-1 text-slate-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                  title="Delete conversation"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main AI Tutoring Workspace */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-9">
        {/* Top Controls + Tutor Personality Selector */}
        <div className="space-y-3 border-b border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="grid gap-2 sm:grid-cols-6">
            <select
              value={selectedSubjectId}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none dark:border-slate-700 dark:bg-slate-900"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={selectedTopicId}
              onChange={(e) => setSelectedTopicId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none dark:border-slate-700 dark:bg-slate-900 sm:col-span-2"
            >
              {availableTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>

            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none dark:border-slate-700 dark:bg-slate-900"
            >
              {['Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'].map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="FOUNDATIONAL">Foundational</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="ENGLISH">English</option>
              <option value="HINDI">Hindi (हिंदी)</option>
              <option value="GUJARATI">Gujarati (ગુજરાતી)</option>
            </select>
          </div>

          {/* Tutor Personalities + Olostep + Concept Diagram + Quiz From Chat */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {PERSONALITIES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  title={p.desc}
                  onClick={() => setPersonality(p.id)}
                  className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    personality === p.id
                      ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowDiagram((v) => !v)}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
              >
                {showDiagram ? 'Hide Concept Map' : 'Concept Diagram'}
              </button>
              <button
                type="button"
                onClick={() => setShowResearch((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50/70 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300 cursor-pointer"
              >
                <Globe className="h-3 w-3" />
                Olostep Sources {attachedResourceIds.length > 0 ? `(${attachedResourceIds.length})` : ''}
              </button>
              {selectedSubjectId && selectedTopicId && (
                <Link
                  to={`/app/quizzes?subjectId=${selectedSubjectId}&topicId=${selectedTopicId}`}
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 dark:bg-slate-800"
                >
                  <Sparkles className="h-3 w-3 text-violet-300" /> Quiz From Topic
                </Link>
              )}
            </div>
          </div>

          {showDiagram && currentTopic && (
            <div className="rounded-xl border border-purple-200 bg-white p-4 dark:border-purple-800/60 dark:bg-slate-900">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-300">
                Visual Concept Architecture — {currentTopic.title}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {currentTopic.keyConcepts.map((kc, idx) => (
                  <div key={kc} className="flex items-center gap-2">
                    <div className="rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50 to-purple-50 px-3 py-1.5 text-xs font-bold text-slate-800 dark:border-blue-800 dark:from-blue-950/50 dark:to-purple-950/50 dark:text-slate-100">
                      {idx + 1}. {kc}
                    </div>
                    {idx < currentTopic.keyConcepts.length - 1 && (
                      <span className="text-xs font-bold text-slate-400">→</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {showResearch && (
            <div className="rounded-xl border border-blue-100 bg-white p-3 dark:border-blue-900 dark:bg-slate-900">
              <form onSubmit={handleOlostepSearch} className="flex gap-2">
                <input
                  type="text"
                  value={researchQuery}
                  onChange={(e) => setResearchQuery(e.target.value)}
                  placeholder="Search permitted public websites via Olostep..."
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none dark:border-slate-700 dark:bg-slate-950"
                />
                <Button type="submit" size="sm" loading={searchingResearch}>
                  <Search className="h-3.5 w-3.5" /> Search
                </Button>
              </form>
              {resources.length > 0 && (
                <div className="mt-2 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                  {resources.slice(0, 6).map((res) => {
                    const active = attachedResourceIds.includes(res.id);
                    return (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => toggleAttachResource(res.id)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                            : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {res.title.slice(0, 40)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {detectedGaps.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="flex items-center gap-1 text-[11px] font-bold uppercase text-purple-700 dark:text-purple-300">
                <Target className="h-3.5 w-3.5" /> Pinpointed Gaps:
              </span>
              {detectedGaps.map((gap) => (
                <Badge key={gap} tone="purple">
                  {gap}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Messages Canvas */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.length === 0 ? (
            <div className="mx-auto max-w-xl py-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg">
                <Bot className="h-7 w-7" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-slate-950 dark:text-white">
                {PERSONALITIES.find((p) => p.id === personality)?.label} Ready
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Ask anything about <strong>{currentTopic?.title ?? 'your studies'}</strong> in{' '}
                <strong>{language}</strong> ({grade}). Responses include structured formulas, code,
                and understanding checks.
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {[
                  'Where do students usually get stuck on this topic?',
                  'Explain the core formula with a real-life example',
                  'Walk me through a problem step-by-step and test me',
                ].map((starter) => (
                  <button
                    key={starter}
                    onClick={() => sendMessage(starter, 'ASK')}
                    className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300 cursor-pointer"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.sender === 'USER';
              return (
                <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3.5 ${
                      isUser
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-sm text-white shadow-sm'
                        : 'border border-slate-200 bg-slate-50/80 text-slate-800 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-100'
                    }`}
                  >
                    {!isUser && (
                      <div className="mb-2 flex items-center justify-between gap-4 border-b border-slate-200/70 pb-1.5 dark:border-slate-800">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-300">
                          <Bot className="h-3.5 w-3.5" /> OneTutor ({PERSONALITIES.find((p) => p.id === personality)?.label})
                        </span>
                        <div className="flex items-center gap-2">
                          {msg.metadata?.aiProvider && (
                            <span className="text-[10px] font-semibold uppercase text-slate-400">
                              {msg.metadata.aiProvider === 'gemini' ? 'Google Gemini' : 'Adaptive Engine'}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleSaveToNotes(msg)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                          >
                            <BookmarkPlus className="h-3 w-3 text-blue-600" /> Save to Notes
                          </button>
                        </div>
                      </div>
                    )}

                    {isUser ? (
                      <p className="leading-relaxed">{msg.content}</p>
                    ) : (
                      <RichTutorContent content={msg.content} />
                    )}

                    {!isUser && msg.metadata?.references && msg.metadata.references.length > 0 && (
                      <div className="mt-3 border-t border-slate-200/80 pt-2 dark:border-slate-800">
                        <div className="text-[10px] font-bold uppercase text-slate-500">
                          Grounded References (Olostep)
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {msg.metadata.references.map((ref) => (
                            <a
                              key={ref.id}
                              href={ref.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-medium text-blue-700 hover:underline dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300"
                            >
                              {ref.title.slice(0, 36)}
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                Thinking as {PERSONALITIES.find((p) => p.id === personality)?.label}...
              </div>
            </div>
          )}

          {suggestedNextStep && !sending && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-950 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
              <span>
                <strong>Recommended Next:</strong> {suggestedNextStep}
              </span>
              {selectedSubjectId && selectedTopicId && (
                <Link
                  to={`/app/quizzes?subjectId=${selectedSubjectId}&topicId=${selectedTopicId}`}
                  className="font-bold text-purple-700 hover:underline dark:text-purple-300"
                >
                  Verify Mastery →
                </Link>
              )}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Pedagogical Quick Actions & Input */}
        <div className="border-t border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          {error && (
            <div className="mb-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
            {(
              [
                ['SIMPLER', 'Explain Simpler', HelpCircle],
                ['EXAMPLE', 'Show Example', Lightbulb],
                ['STEP_BY_STEP', 'Step-by-Step', ListChecks],
                ['PRACTICE', 'Practice Question', Sparkles],
              ] as const
            ).map(([actionType, label, Icon]) => (
              <button
                key={actionType}
                type="button"
                disabled={sending}
                onClick={() =>
                  sendMessage(
                    input.trim() || `${label} for ${currentTopic?.title ?? 'this topic'}`,
                    actionType
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <Icon className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" /> {label}
              </button>
            ))}

            {followUpPrompts.slice(0, 2).map((fp) => (
              <button
                key={fp}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(fp, 'FOLLOW_UP')}
                className="rounded-lg border border-purple-200 bg-purple-50/70 px-3 py-1.5 text-xs font-medium text-purple-800 hover:bg-purple-100 dark:border-purple-800 dark:bg-purple-950/40 dark:text-purple-300 cursor-pointer"
              >
                {fp}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input, activeConversationId ? 'FOLLOW_UP' : 'ASK');
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask ${PERSONALITIES.find((p) => p.id === personality)?.label} in ${language}...`}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950"
            />
            <Button type="submit" loading={sending} disabled={!input.trim()}>
              <Send className="h-4 w-4" /> Send
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
