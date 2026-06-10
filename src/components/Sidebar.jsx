import React from 'react';
import { Folder, Share2, Tag, SquarePen, FolderPlus, X } from 'lucide-react';

export default function Sidebar({ folders = [], activeFolder, theme, onSelectFolder, onCreateFolder, onDeleteFolder, onCreateNote }) {
  const isDark = theme === 'dark';

  // Absolute protection: Ensure folders is always an array before doing anything
  const safeFolders = Array.isArray(folders) ? folders : ['Notes'];

  return (
    <div className={`w-64 border-r p-4 flex flex-col justify-between select-none h-full transition-colors duration-300 ${
      isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-gray-50 border-gray-200 text-gray-700'
    }`}>
      <div>
        {/* Top Control Header */}
        <div className={`flex items-center justify-between px-2 py-1.5 mb-4 ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
          <div className="flex items-center gap-2 text-sm font-medium">
            <Share2 size={16} /> <span>Shared</span>
          </div>
          <button 
            onClick={onCreateNote} 
            className={`p-1 rounded transition cursor-pointer ${isDark ? 'hover:bg-slate-800 text-pink-400' : 'hover:bg-gray-200 text-blue-600'}`}
            title="Create New Note"
          >
            <SquarePen size={18} />
          </button>
        </div>
        
        {/* Account Header Section */}
        <div className="flex items-center justify-between px-2 mb-2">
          <span className={`text-xs font-semibold tracking-wider ${isDark ? 'text-slate-500' : 'text-gray-400'}`}>iCloud</span>
          <button 
            onClick={onCreateFolder} 
            className={`transition cursor-pointer ${isDark ? 'text-slate-500 hover:text-pink-400' : 'text-gray-400 hover:text-blue-600'}`}
            title="Add New Folder"
          >
            <FolderPlus size={14} />
          </button>
        </div>

        {/* Actionable Folders Grid Navigator */}
        <nav className="space-y-0.5">
          {safeFolders.map(folder => {
            const folderName = typeof folder === 'object' ? (folder.name || folder.id) : folder;
            const isActive = folderName === activeFolder;

            return (
              <div 
                key={folderName}
                onClick={() => onSelectFolder && onSelectFolder(folderName)}
                className={`group flex items-center justify-between px-2 py-1.5 rounded font-medium cursor-pointer transition ${
                  isActive 
                    ? (isDark ? 'bg-slate-800 text-pink-400' : 'bg-blue-50 text-blue-700') 
                    : (isDark ? 'hover:bg-slate-900 text-slate-300' : 'hover:bg-gray-200/50 text-gray-700')
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Folder size={18} className={isActive ? (isDark ? 'text-pink-400 fill-pink-400/10' : 'text-blue-500 fill-blue-500/10') : 'text-gray-400'} />
                  <span className="text-sm truncate">{folderName}</span>
                </div>

                {folderName !== 'Notes' && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onDeleteFolder) onDeleteFolder(folderName, e);
                    }}
                    className={`opacity-0 group-hover:opacity-100 p-0.5 rounded transition cursor-pointer ${
                      isDark ? 'hover:bg-slate-700 text-slate-400 hover:text-rose-400' : 'hover:bg-gray-200 text-gray-400 hover:text-red-500'
                    }`}
                    title="Delete Folder"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      <div>
        <div className={`text-xs font-semibold tracking-wider px-2 mb-2 ${isDark ? 'text-slate-500' : 'text-gray-400'}`}>Tags</div>
        <div className={`flex items-center gap-1.5 px-2 py-1 text-xs w-fit rounded-full ${
          isDark ? 'text-pink-400 bg-pink-950/40 border border-pink-900/30' : 'text-gray-500 bg-gray-200/40'
        }`}>
          <Tag size={12} /> <span>#school</span>
        </div>
      </div>
    </div>
  );
}