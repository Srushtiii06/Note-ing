import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import NoteList from './components/NoteList';
import Editor from './components/Editor';

// Persistent LocalStorage Helpers with explicit fallback protection
const getInitialNotes = () => {
  try {
    const saved = localStorage.getItem('noteing_notes');
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error("Failed to parse notes from localStorage", e);
  }
  return [
    {
      id: '1',
      title: 'Welcome to your Workspace ✨',
      content: 'Tap to see your premium desk layout...',
      date: '4/1/26',
      folder: 'Notes',
      savedDrawingDataArray: []
    }
  ];
};

const getInitialFolders = () => {
  try {
    const saved = localStorage.getItem('noteing_folders');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.error("Failed to parse folders from localStorage", e);
  }
  return ['Notes', 'University Docs 🌸', 'exam'];
};

// Retrieve theme setting or fallback to light mode default
const getInitialTheme = () => {
  const savedTheme = localStorage.getItem('noteing_theme');
  return savedTheme === 'dark' ? 'dark' : 'light';
};

export default function App() {
  const [notes, setNotes] = useState(getInitialNotes);
  const [folders, setFolders] = useState(getInitialFolders);
  const [theme, setTheme] = useState(getInitialTheme);
  
  const [activeFolder, setActiveFolder] = useState('Notes');
  const [activeNoteId, setActiveNoteId] = useState(null);
  const [isNoteListOpen, setIsNoteListOpen] = useState(true);

  // Custom Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const filteredNotes = notes.filter(note => (note.folder || 'Notes') === activeFolder);
  const activeNote = notes.find(n => n.id === activeNoteId);
  const isDark = theme === 'dark';

  // Automatically fall back to the first note of a folder if none is active
  useEffect(() => {
    if (filteredNotes.length > 0 && !filteredNotes.some(n => n.id === activeNoteId)) {
      setActiveNoteId(filteredNotes[0].id);
    } else if (filteredNotes.length === 0) {
      setActiveNoteId(null);
    }
  }, [activeFolder]);

  // Sync state mutations to LocalStorage disk snapshots safely
  useEffect(() => {
    if (notes) {
      localStorage.setItem('noteing_notes', JSON.stringify(notes));
    }
  }, [notes]);

  useEffect(() => {
    if (folders && Array.isArray(folders)) {
      localStorage.setItem('noteing_folders', JSON.stringify(folders));
    }
  }, [folders]);

  // Save theme selection permanently
  useEffect(() => {
    localStorage.setItem('noteing_theme', theme);
  }, [theme]);

  const handleUpdateNote = (id, updatedFields) => {
    setNotes(prev => prev.map(n => n.id === id ? { ...n, ...updatedFields } : n));
  };

  const handleDeleteNote = (id) => {
    const updated = notes.filter(n => n.id !== id);
    setNotes(updated);
    if (activeNoteId === id) {
      const remainingFolderNotes = updated.filter(note => (note.folder || 'Notes') === activeFolder);
      setActiveNoteId(remainingFolderNotes[0]?.id || null);
    }
  };

  const handleCreateNote = () => {
    const newId = Date.now().toString();
    const newNote = {
      id: newId,
      title: 'Untitled Note',
      content: '',
      date: new Date().toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' }),
      folder: activeFolder,
      savedDrawingDataArray: []
    };
    setNotes(prev => [newNote, ...prev]);
    setActiveNoteId(newId);
  };

  const handleFolderSubmit = (e) => {
    if (e) e.preventDefault();
    const trimmedName = newFolderName.trim();
    if (trimmedName && !folders.includes(trimmedName)) {
      setFolders(prev => [...prev, trimmedName]);
      setActiveFolder(trimmedName);
    }
    setNewFolderName('');
    setIsModalOpen(false);
  };

  const handleDeleteFolder = (folderName, e) => {
    if (folderName === 'Notes') return;
    setFolders(prev => prev.filter(f => f !== folderName));
    setNotes(prev => prev.filter(n => n.folder !== folderName));
    if (activeFolder === folderName) {
      setActiveFolder('Notes');
    }
  };

  return (
    <div className={`flex h-screen w-screen overflow-hidden antialiased transition-colors duration-300 ${
      isDark ? 'bg-slate-950 text-slate-100 dark' : 'bg-slate-50 text-slate-900'
    }`}>
      <Sidebar 
        folders={folders || ['Notes']} 
        activeFolder={activeFolder} 
        theme={theme}
        onSelectFolder={(f) => setActiveFolder(f)}
        onCreateFolder={() => setIsModalOpen(true)}
        onDeleteFolder={handleDeleteFolder}
        onCreateNote={handleCreateNote}
      />

      <div 
        className={`h-full border-r transition-all duration-300 ease-in-out overflow-hidden flex-shrink-0 ${
          isNoteListOpen ? 'w-80 opacity-100' : 'w-0 opacity-0 pointer-events-none'
        } ${isDark ? 'border-slate-800 bg-slate-900' : 'border-pink-100/40 bg-white'}`}
      >
        <NoteList 
          notes={filteredNotes} 
          activeId={activeNoteId} 
          onSelect={setActiveNoteId} 
          theme={theme}
        />
      </div>

      <Editor 
        note={activeNote} 
        onUpdate={handleUpdateNote} 
        onDelete={handleDeleteNote}
        isNoteListOpen={isNoteListOpen}
        onToggleNoteList={() => setIsNoteListOpen(!isNoteListOpen)}
        theme={theme}
        onToggleTheme={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')}
      />

      {/* Custom Modal Backdrop */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs">
          <div 
            className={`w-full max-w-sm p-6 rounded-2xl border shadow-2xl scale-[1.02] transition-transform duration-200 ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-pink-100 text-slate-800'
            }`}
          >
            <h3 className="text-lg font-extrabold tracking-tight mb-1">Create New Folder</h3>
            <p className={`text-xs mb-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Organize your custom workspace collections.</p>
            
            <form onSubmit={handleFolderSubmit} className="space-y-4">
              <input
                type="text"
                autoFocus
                placeholder="e.g., Exams 📚"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl border text-sm font-medium bg-transparent outline-none transition-all ${
                  isDark 
                    ? 'border-slate-800 text-slate-100 focus:border-pink-500 focus:ring-1 focus:ring-pink-500' 
                    : 'border-slate-200 text-slate-800 focus:border-pink-400 focus:ring-1 focus:ring-pink-400'
                }`}
              />

              <div className="flex items-center justify-end gap-2.5 text-xs font-bold pt-2">
                <button
                  type="button"
                  onClick={() => { setIsModalOpen(false); setNewFolderName(''); }}
                  className={`px-4 py-2.5 rounded-xl transition ${
                    isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newFolderName.trim()}
                  className="px-4 py-2.5 bg-gradient-to-r from-pink-500 to-pink-400 text-white rounded-xl shadow-md shadow-pink-500/20 hover:opacity-95 transition disabled:opacity-40 disabled:pointer-events-none"
                >
                  Create Folder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}