import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const COLOR_OPTIONS = [
  { id: 'amber', label: 'Warm Butter', swatch: 'bg-[#FEF3C7] border-amber-400' },
  { id: 'rose', label: 'Soft Rose', swatch: 'bg-[#FFE4E6] border-rose-300' },
  { id: 'emerald', label: 'Sage Mint', swatch: 'bg-[#DCFCE7] border-emerald-300' },
  { id: 'sky', label: 'Clear Sky', swatch: 'bg-[#E0F2FE] border-sky-300' },
];

export default function WishModal({ isOpen, honoreeName, editingNote, onClose, onSubmit }) {
  const [author, setAuthor] = useState('');
  const [message, setMessage] = useState('');
  const [color, setColor] = useState('amber');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isEditing = Boolean(editingNote);

  useEffect(() => {
    if (!isOpen) return;
    if (editingNote) {
      setAuthor(editingNote.author || '');
      setMessage(editingNote.message || '');
      setColor(editingNote.color || 'amber');
    } else {
      setAuthor('');
      setMessage('');
      setColor('amber');
    }
    setError('');
  }, [isOpen, editingNote]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!author.trim() || !message.trim()) {
      setError('Please enter your name and a short farewell message.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onSubmit({ author: author.trim(), message: message.trim(), color });
      setAuthor('');
      setMessage('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save note.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit farewell note' : 'Leave a farewell note'}
      className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FAF8F4] rounded-2xl border border-stone-200 shadow-2xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h3 className="font-display text-2xl font-bold text-stone-900">
              {isEditing ? 'Edit Farewell Note' : 'Pin a Farewell Note'}
            </h3>
            <p className="text-sm text-stone-500 mt-0.5">
              Share a favorite memory or warm wishes for {honoreeName}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-stone-500 hover:text-stone-900 rounded-lg hover:bg-stone-200/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="wish-author" className="block text-xs font-semibold text-stone-700 mb-1.5">
              Your Name
            </label>
            <input
              id="wish-author"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              maxLength={48}
              placeholder="e.g., Jordan"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-600/30 focus:border-amber-600"
            />
          </div>

          <div>
            <label htmlFor="wish-message" className="block text-xs font-semibold text-stone-700 mb-1.5">
              Farewell Message
            </label>
            <textarea
              id="wish-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={280}
              placeholder={`Write a warm message for ${honoreeName}...`}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-600/30 focus:border-amber-600 resize-none"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-stone-700 mb-2">Note Paper Color</span>
            <div className="flex items-center gap-3">
              {COLOR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setColor(opt.id)}
                  aria-label={opt.label}
                  className={`w-8 h-8 rounded-md border-2 transition-transform cursor-pointer ${opt.swatch} ${
                    color === opt.id ? 'ring-2 ring-stone-900 scale-110' : 'opacity-80 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          {error && <p className="text-xs font-medium text-rose-700">{error}</p>}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-stone-600 hover:text-stone-900 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
            >
              {submitting
                ? isEditing
                  ? 'Saving...'
                  : 'Pinning...'
                : isEditing
                  ? 'Save Changes'
                  : 'Pin Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}