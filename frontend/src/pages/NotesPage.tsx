import React, { useMemo, useState } from 'react';
import { Download, FileText, Plus, Search, Trash2 } from 'lucide-react';
import { useLearningOS } from '../context/LearningOSContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';

export function NotesPage() {
  const { notes, addNote, deleteNote } = useLearningOS();
  const { notify } = useToast();

  const [search, setSearch] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(notes[0]?.id ?? null);
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [subjectName, setSubjectName] = useState('Mathematics');
  const [tagsRaw, setTagsRaw] = useState('Key Concept, Revision');
  const [content, setContent] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.subjectName.toLowerCase().includes(q)
    );
  }, [notes, search]);

  const activeNote =
    filtered.find((n) => n.id === selectedNoteId) ?? filtered[0] ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    addNote({
      title,
      subjectName,
      tags: tagsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      content,
      source: 'MANUAL',
    });
    setTitle('');
    setContent('');
    setShowCreate(false);
    notify('Note Created', 'Saved to your study notebook (+20 XP).', 'success');
  };

  const handleExport = () => {
    if (!activeNote) return;
    const blob = new Blob([`# ${activeNote.title}\n\n${activeNote.content}`], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeNote.title.toLowerCase().replace(/\s+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            Study Notes Workspace
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Notes captured from AI Tutor explanations, Interactive Lessons, and personal summaries.
          </p>
        </div>

        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4" /> New Note
        </Button>
      </div>

      {notes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No notes saved yet"
          description="Click 'Save to Notes' on any AI Tutor response or create a custom note."
          action={
            <Button onClick={() => setShowCreate(true)} size="sm">
              Create First Note
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Notes List */}
          <Card className="flex flex-col overflow-hidden lg:col-span-4">
            <div className="border-b border-slate-100 p-3 dark:border-slate-800">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter notes..."
                  className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-xs outline-none dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((n) => (
                <div
                  key={n.id}
                  onClick={() => setSelectedNoteId(n.id)}
                  className={`cursor-pointer p-4 transition ${
                    activeNote?.id === n.id
                      ? 'bg-blue-50/70 dark:bg-blue-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="blue">{n.subjectName}</Badge>
                    <span className="text-[10px] font-semibold uppercase text-slate-400">
                      {n.source.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                    {n.title}
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">{n.content}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Note Reader */}
          <Card className="p-6 lg:col-span-8">
            {activeNote ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="purple">{activeNote.subjectName}</Badge>
                      {activeNote.tags.map((t) => (
                        <Badge key={t} tone="slate">
                          {t}
                        </Badge>
                      ))}
                    </div>
                    <h2 className="mt-2 font-display text-xl font-extrabold text-slate-950 dark:text-white">
                      {activeNote.title}
                    </h2>
                    <div className="mt-1 text-xs text-slate-400">
                      Updated {new Date(activeNote.updatedAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={handleExport}>
                      <Download className="h-3.5 w-3.5" /> Export .md
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        deleteNote(activeNote.id);
                        notify('Note Deleted', 'Removed from your notebook.', 'info');
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                    </Button>
                  </div>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {activeNote.content}
                </pre>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Select a note to read.</p>
            )}
          </Card>
        </div>
      )}

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create Study Note"
        subtitle="Capture formulas, proofs, or key concepts"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Computer Science'].map(
                (s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                )
              )}
            </select>
            <input
              type="text"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="Comma-separated tags"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <textarea
            rows={6}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write markdown notes, formulas, or examples..."
            className="w-full rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Note</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
