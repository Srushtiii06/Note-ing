import React from 'react';

export default function NoteList({ notes = [], activeId, onSelect, theme }) {
  const isDark = theme === 'dark';

  return (
    <div className={`w-full h-full flex flex-col select-none transition-colors duration-300 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      {/* Top Header Label Banner */}
      <div className={`h-16 border-b flex items-center justify-between px-6 ${
        isDark ? 'border-slate-800 bg-slate-900' : 'border-pink-100/30 bg-gradient-to-r from-white to-pink-50/10'
      }`}>
        <h2 className={`text-xl font-extrabold tracking-tight ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>My Notes</h2>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
          isDark ? 'bg-pink-950 text-pink-400 border border-pink-900/30' : 'bg-pink-100/50 text-pink-600'
        }`}>
          {notes.length} {notes.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {/* Note Cards List Stack Frame */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {notes.length === 0 ? (
          <div className="h-40 flex flex-col items-center justify-center text-slate-500 text-sm">
            <p className="font-medium">No notes inside this folder</p>
          </div>
        ) : (
          notes.map((note) => {
            const isActive = String(note.id) === String(activeId);

            return (
              <div
                key={note.id}
                onClick={() => onSelect && onSelect(note.id)}
                className={`w-full p-4 rounded-2xl border transition-all duration-200 cursor-pointer text-left ${
                  isActive
                    ? 'bg-gradient-to-r from-pink-500 to-pink-400 text-white border-pink-500 shadow-md shadow-pink-500/20 scale-[1.01]'
                    : isDark
                      ? 'bg-slate-800/60 hover:bg-slate-800 border-slate-800 text-slate-300'
                      : 'bg-white hover:bg-slate-50 border-slate-100 text-slate-700 hover:border-pink-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h3 className={`text-sm font-bold truncate ${isActive ? 'text-white' : (isDark ? 'text-slate-100' : 'text-slate-800')}`}>
                    {note.title || 'Untitled Note'}
                  </h3>
                  {note.attachmentType && (
                    <span className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-md tracking-wider ${
                      isActive ? 'bg-white/20 text-white' : (isDark ? 'bg-pink-950 text-pink-400' : 'bg-pink-50 text-pink-500')
                    }`}>
                      {note.attachmentType}
                    </span>
                  )}
                </div>

                <p className={`text-xs truncate max-w-xs mb-2 ${isActive ? 'text-pink-50' : 'text-slate-400'}`}>
                  {note.content || 'No additional content'}
                </p>

                <div className="flex items-center justify-between text-[10px] font-medium tracking-wide">
                  <span className={isActive ? 'text-pink-100' : 'text-slate-500'}>
                    {note.date || 'Today'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}