import React from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';

const MAX_EDITS = 3;

const NOTE_PALETTES = {
  amber: {
    card: 'bg-[#FEF3C7] border-amber-300/80 text-stone-900',
    pin: 'bg-amber-600',
    tilt: '-rotate-1',
  },
  rose: {
    card: 'bg-[#FFE4E6] border-rose-200 text-stone-900',
    pin: 'bg-rose-500',
    tilt: 'rotate-1',
  },
  emerald: {
    card: 'bg-[#DCFCE7] border-emerald-200 text-stone-900',
    pin: 'bg-emerald-600',
    tilt: '-rotate-[0.5deg]',
  },
  sky: {
    card: 'bg-[#E0F2FE] border-sky-200 text-stone-900',
    pin: 'bg-sky-600',
    tilt: 'rotate-[1.5deg]',
  },
};

export default function NotesCorkboard({ notes, onOpenWishModal, onEditNote, onDeleteNote }) {
  return (
    <section id="notes" className="py-14 lg:py-16 bg-[#F4EFE6] border-t border-stone-200/80">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-amber-800 mb-1.5">
              Team Guestbook
              <span aria-hidden="true" className="mx-2 text-stone-400">·</span>
              <span className="font-mono tabular-nums text-stone-500">{notes.length} pinned notes</span>
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-stone-900">
              Messages &amp; Memories from the Team
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenWishModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Add Your Note
          </button>
        </div>

        {/* Warm Framed Corkboard */}
        <div className="p-3 sm:p-4 rounded-2xl bg-[#B68550] shadow-[inset_0_2px_6px_rgba(0,0,0,0.2)] border border-[#966A3A]">
          <div className="corkboard-surface rounded-xl p-5 sm:p-8 shadow-inner">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {notes.map((note, idx) => {
                const palette = NOTE_PALETTES[note.color] || NOTE_PALETTES.amber;
                const editsUsed = note.editCount ?? 0;
                const canEdit = editsUsed < MAX_EDITS;

                return (
                  <article
                    key={note.id}
                    className={`group relative p-5 pt-8 rounded-sm border shadow-[0_6px_14px_rgba(68,40,12,0.14)] transition-transform duration-200 hover:rotate-0 hover:-translate-y-0.5 flex flex-col justify-between min-h-[170px] ${palette.card} ${
                      idx % 2 === 0 ? palette.tilt : 'rotate-1'
                    }`}
                  >
                    {/* Pushpin */}
                    <span
                      aria-hidden="true"
                      className={`w-3 h-3 rounded-full ${palette.pin} ring-2 ring-white/70 shadow-sm absolute top-2.5 left-1/2 -translate-x-1/2`}
                    />

                    {/* Edit (hidden after 3 edits) & Delete Actions */}
                    <div className="absolute top-2 right-2 flex items-center gap-1 opacity-75 group-hover:opacity-100 transition-opacity">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onEditNote(note)}
                          aria-label={`Edit note by ${note.author}`}
                          title={`Edit note (${MAX_EDITS - editsUsed} left)`}
                          className="p-1 rounded text-stone-600 hover:text-stone-900 hover:bg-black/5 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteNote(note.id)}
                        aria-label={`Delete note by ${note.author}`}
                        title="Delete note"
                        className="p-1 rounded text-stone-600 hover:text-rose-700 hover:bg-black/5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="font-display italic text-[15px] leading-relaxed text-stone-800 break-words">
                      &ldquo;{note.message}&rdquo;
                    </p>

                    <p className="mt-4 text-xs font-semibold text-stone-700 text-right">
                      — {note.author}
                    </p>
                  </article>
                );
              })}

              {/* Interactive Add Memory Card */}
              <button
                type="button"
                onClick={onOpenWishModal}
                className="min-h-[170px] p-5 rounded-sm bg-[#FEF9EE]/90 hover:bg-white border border-dashed border-amber-800/35 shadow-[0_4px_10px_rgba(68,40,12,0.1)] flex flex-col items-center justify-center text-center transition-all hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-700"
              >
                <Plus className="w-6 h-6 text-stone-700 mb-2" />
                <span className="font-display italic text-base font-medium text-stone-800">
                  Leave your memory...
                </span>
                <span className="text-xs text-stone-500 mt-1">Pin a note to the board</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}