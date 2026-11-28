import React, { useEffect, useState } from 'react';
import { FolderOpen, Server, X } from 'lucide-react';

export default function SetupDeployModal({ isOpen, config, onClose, onSaveConfig }) {
  const [activeTab, setActiveTab] = useState('drive');
  const [form, setForm] = useState(config);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(config);
  }, [config, isOpen]);

  if (!isOpen) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSaveConfig(form);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Google Drive and Render Deployment Setup"
      className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#FAF8F4] rounded-2xl border border-stone-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-stone-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 p-1 bg-stone-100 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('drive')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'drive' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Google Drive &amp; Details
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('render')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'render' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
              }`}
            >
              <Server className="w-3.5 h-3.5" />
              Spring Boot &amp; Render Deploy
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup modal"
            className="p-1.5 text-stone-500 hover:text-stone-900 rounded-lg hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto">
          {activeTab === 'drive' ? (
            <form onSubmit={handleSave} className="space-y-5">
              <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200/80 text-sm text-stone-700 space-y-1.5">
                <p className="font-semibold text-stone-900">
                  How to connect your free 15GB Google Drive (No Google Cloud required)
                </p>
                <ol className="list-decimal list-inside space-y-1 text-xs leading-relaxed text-stone-600">
                  <li>Create a folder in Google Drive and upload your farewell photos or MP4 clips.</li>
                  <li>Right-click the folder &rarr; <strong>Share</strong> &rarr; under General access select <strong>Anyone with the link (Viewer)</strong>.</li>
                  <li>Paste the folder link or Folder ID below and click <strong>Save &amp; Load Photos</strong>.</li>
                </ol>
              </div>

              {/* <div>
                <label htmlFor="cfg-folder" className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Public Google Drive Folder URL or ID
                </label>
                <input
                  id="cfg-folder"
                  type="text"
                  value={form.folderId || ''}
                  onChange={(e) => setForm({ ...form, folderId: e.target.value })}
                  placeholder="https://drive.google.com/drive/folders/1AbCdEf... (leave empty for sample photos)"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 font-mono focus:outline-none focus:ring-2 focus:ring-amber-600/30 focus:border-amber-600"
                />
              </div> */}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cfg-team" className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Team / Brand Name
                  </label>
                  <input
                    id="cfg-team"
                    type="text"
                    value={form.teamName || ''}
                    onChange={(e) => setForm({ ...form, teamName: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-stone-300 rounded-lg text-stone-900"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-honoree" className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Honoree Name
                  </label>
                  <input
                    id="cfg-honoree"
                    type="text"
                    value={form.honoreeName || ''}
                    onChange={(e) => setForm({ ...form, honoreeName: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-stone-300 rounded-lg text-stone-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cfg-kicker" className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Greeting Kicker
                  </label>
                  <input
                    id="cfg-kicker"
                    type="text"
                    value={form.headlineKicker || ''}
                    onChange={(e) => setForm({ ...form, headlineKicker: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-stone-300 rounded-lg text-stone-900"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-years" className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Years Span
                  </label>
                  <input
                    id="cfg-years"
                    type="text"
                    value={form.yearsRange || ''}
                    onChange={(e) => setForm({ ...form, yearsRange: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 font-mono"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cfg-headline" className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Hero Headline
                </label>
                <input
                  id="cfg-headline"
                  type="text"
                  value={form.headlineTitle || ''}
                  onChange={(e) => setForm({ ...form, headlineTitle: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-stone-300 rounded-lg text-stone-900"
                />
              </div>

              <div>
                <label htmlFor="cfg-subtitle" className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Tribute Message
                </label>
                <textarea
                  id="cfg-subtitle"
                  rows={2}
                  value={form.subtitle || ''}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 resize-none"
                />
              </div>

              {error && <p className="text-xs font-medium text-rose-700">{error}</p>}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-stone-600 hover:text-stone-900 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save & Load Photos'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4 text-sm text-stone-700">
              <p className="leading-relaxed">
                This repository includes both the React frontend and a complete Java 17 Spring Boot backend in{' '}
                <code className="font-mono text-xs bg-stone-200/70 px-1.5 py-0.5 rounded">/springboot-backend</code>{' '}
                along with a multi-stage <code className="font-mono text-xs bg-stone-200/70 px-1.5 py-0.5 rounded">Dockerfile</code> and{' '}
                <code className="font-mono text-xs bg-stone-200/70 px-1.5 py-0.5 rounded">render.yaml</code> ready for Render.
              </p>

              {/* <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-2.5 text-xs">
                <p className="font-semibold text-stone-900 text-sm">Deploy to Render in 4 Steps</p>
                <ol className="list-decimal list-inside space-y-1.5 leading-relaxed text-stone-600">
                  <li>Push this project folder to a GitHub repository.</li>
                  <li>In Render, click <strong>New + &rarr; Web Service</strong> and connect your repo.</li>
                  <li>Choose <strong>Docker</strong> runtime (uses the root <code className="font-mono">Dockerfile</code> to build React + Spring Boot <code className="font-mono">.jar</code> together).</li>
                  <li>Set the environment variable <code className="font-mono bg-stone-100 px-1 rounded">DRIVE_FOLDER_ID</code> to your public Google Drive folder ID and deploy!</li>
                </ol>
              </div>

              <div className="bg-stone-900 text-stone-200 rounded-xl p-4 font-mono text-xs overflow-x-auto leading-relaxed">
                <p className="text-amber-400 mb-1">Spring Boot REST Endpoints Included:</p>
                <p>GET  /api/memories?folderId=...  &rarr; Fetches public Drive folder photos/videos</p>
                <p>GET  /api/drive/media/{'{fileId}'}  &rarr; Streams Drive photo/video with CORS</p>
                <p>GET  /api/notes                  &rarr; Lists pinned team farewell notes</p>
                <p>POST /api/notes                  &rarr; Saves a new farewell note</p>
              </div> */}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
