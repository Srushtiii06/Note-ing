import React, { useRef, useState, useEffect } from 'react';
import { Type, Paperclip, Highlighter, Trash2, Pencil, Eraser, Heart, ChevronDown, ChevronUp, Menu, SidebarClose, Sun, Moon } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export default function Editor({ note, onUpdate, onDelete, isNoteListOpen, onToggleNoteList, theme, onToggleTheme }) {
  const fileInputRef = useRef(null);
  const containerRef = useRef(null);
  const canvasRefs = useRef([]);
  const pdfCanvasRefs = useRef([]);
  const contextsRef = useRef([]);

  // Keep track of the current drawing path coordinates to prevent overlapping strokes
  const currentPathRef = useRef([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState('text'); 
  const [penColor, setPenColor] = useState('#EC4899'); 
  const [pageDimensions, setPageDimensions] = useState([]);
  const [isHeaderExpanded, setIsHeaderExpanded] = useState(true);

  const isDark = theme === 'dark';

  const penColors = [
    { color: '#EC4899', title: 'Cotton Candy' },
    { color: '#8B5CF6', title: 'Pastel Purple' },
    { color: '#3B82F6', title: 'Sky Blue' },
    { color: '#10B981', title: 'Mint Green' },
  ];

  const initializeSketchLayer = (index, forceImageLoad = true) => {
    const sketchCanvas = canvasRefs.current[index];
    if (!sketchCanvas) return;
    
    const ctx = sketchCanvas.getContext('2d');
    if (!ctx) return;
    
    contextsRef.current[index] = ctx;
    
    if (forceImageLoad && note?.savedDrawingDataArray?.[index]) {
      const img = new Image();
      img.onload = () => {
        if (contextsRef.current[index]) {
          ctx.clearRect(0, 0, sketchCanvas.width, sketchCanvas.height);
          ctx.drawImage(img, 0, 0);
        }
      };
      img.src = note.savedDrawingDataArray[index];
    }
  };

  const applyDrawingStyles = (ctx) => {
    if (!ctx) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    if (tool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = isDark ? 'rgba(250, 204, 21, 0.22)' : 'rgba(245, 158, 11, 0.15)'; 
      ctx.lineWidth = 24;
    } else if (tool === 'pen') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = penColor;
      ctx.lineWidth = 4;
    } else if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 28;
    }
  };

  const renderPdfPages = async (pdf, dimensions) => {
    for (let i = 0; i < dimensions.length; i++) {
      const pageNum = dimensions[i].pageIndex;
      
      let attempts = 0;
      while (!pdfCanvasRefs.current[pageNum - 1] && attempts < 20) {
        await new Promise(resolve => setTimeout(resolve, 50));
        attempts++;
      }

      const pdfCanvas = pdfCanvasRefs.current[pageNum - 1];
      if (!pdfCanvas) continue;

      const pdfContext = pdfCanvas.getContext('2d');
      if (!pdfContext) continue;

      try {
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: 1.3 });
        
        pdfCanvas.width = viewport.width;
        pdfCanvas.height = viewport.height;

        await page.render({ canvasContext: pdfContext, viewport }).promise;
        initializeSketchLayer(pageNum - 1, true);
      } catch (err) {
        console.error(`Page ${pageNum} render error: `, err);
      }
    }
  };

  useEffect(() => {
    if (!note) return;
    setPageDimensions([]);
    contextsRef.current = [];
    setIsHeaderExpanded(!(!note.title && !note.content));

    if (note.attachmentUrl && note.attachmentType === 'pdf' && note.pdfBinaryData) {
      try {
        let binaryData;
        if (typeof note.pdfBinaryData === 'string') {
          const binaryString = window.atob(note.pdfBinaryData.split(',')[1] || note.pdfBinaryData);
          const len = binaryString.length;
          binaryData = new Uint8Array(len);
          for (let i = 0; i < len; i++) {
            binaryData[i] = binaryString.charCodeAt(i);
          }
        } else if (note.pdfBinaryData instanceof Uint8Array) {
          binaryData = note.pdfBinaryData;
        } else {
          binaryData = new Uint8Array(Object.values(note.pdfBinaryData));
        }

        const loadingTask = pdfjsLib.getDocument({ data: binaryData });
        
        loadingTask.promise
          .then(async (pdf) => {
            const promises = [];
            for (let i = 1; i <= pdf.numPages; i++) {
              promises.push(
                pdf.getPage(i).then(page => {
                  const viewport = page.getViewport({ scale: 1.3 });
                  return { width: viewport.width, height: viewport.height, pageIndex: i };
                }).catch(() => null)
              );
            }
            
            const dimensions = await Promise.all(promises);
            const validDimensions = dimensions.filter(d => d !== null);
            
            setPageDimensions(validDimensions);
            renderPdfPages(pdf, validDimensions);
          })
          .catch(err => {
            console.error("PDF parsing failed: ", err);
            setPageDimensions([{ width: 650, height: 450, pageIndex: 1 }]);
          });
      } catch (e) {
        console.error("Binary conversions failed: ", e);
        setPageDimensions([{ width: 650, height: 450, pageIndex: 1 }]);
      }
    } else {
      setPageDimensions([{ width: 650, height: 450, pageIndex: 1 }]);
      setTimeout(() => initializeSketchLayer(0, true), 100);
    }
  }, [note?.id, note?.attachmentUrl]);

  const startDrawing = (e, index) => {
    if (tool === 'text' || !contextsRef.current[index]) return;
    
    const rect = canvasRefs.current[index].getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    currentPathRef.current = [{ x, y }];
    setIsDrawing(true);
  };

  const draw = (e, index) => {
    if (!isDrawing || tool === 'text' || !contextsRef.current[index]) return;
    
    const canvas = canvasRefs.current[index];
    const ctx = contextsRef.current[index];
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    currentPathRef.current.push({ x, y });

    // 1. Clear the canvas temporarily to avoid stacking mouse move trails
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 2. Redraw historical drawings first from memory baseline
    if (note?.savedDrawingDataArray?.[index]) {
      const img = new Image();
      img.src = note.savedDrawingDataArray[index];
      // Draw synchronously if complete, otherwise fallback cleanly
      if (img.complete) {
        ctx.drawImage(img, 0, 0);
      }
    }

    // 3. Render the current path stroke strictly ONCE cleanly
    if (currentPathRef.current.length > 1) {
      ctx.save();
      applyDrawingStyles(ctx);
      ctx.beginPath();
      ctx.moveTo(currentPathRef.current[0].x, currentPathRef.current[0].y);
      
      for (let i = 1; i < currentPathRef.current.length; i++) {
        ctx.lineTo(currentPathRef.current[i].x, currentPathRef.current[i].y);
      }
      
      ctx.stroke();
      ctx.restore();
    }
  };

  const stopDrawing = (index) => {
    if (!isDrawing) return;
    setIsDrawing(false);
    
    const canvas = canvasRefs.current[index];
    if (!canvas) return;

    const updatedArray = note.savedDrawingDataArray ? [...note.savedDrawingDataArray] : [];
    updatedArray[index] = canvas.toDataURL();
    
    currentPathRef.current = [];
    onUpdate(note.id, { savedDrawingDataArray: updatedArray });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith('.pdf');
    const reader = new FileReader();
    
    reader.onload = (ev) => {
      const base64String = ev.target.result;
      const fileUrl = URL.createObjectURL(file);
      
      onUpdate(note.id, {
        title: file.name.split('.')[0],
        attachmentUrl: fileUrl,
        attachmentType: isPdf ? 'pdf' : 'image',
        pdfBinaryData: base64String,
        savedDrawingDataArray: []
      });
    };
    
    reader.readAsDataURL(file);
  };

  if (!note) {
    return (
      <div className={`flex-1 flex flex-col items-center justify-center select-none ${isDark ? 'bg-slate-950 text-slate-600' : 'bg-pink-50/20 text-pink-300'}`}>
        <Heart size={24} className="animate-bounce mb-2" />
        <p className="text-sm font-semibold">Select a note to begin workspace editing</p>
      </div>
    );
  }

  return (
    <div className={`flex-1 flex flex-col overflow-hidden h-full w-full transition-colors duration-300 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      
      {/* Top Toolbar */}
      <div className={`h-16 border-b flex items-center justify-between px-6 select-none ${
        isDark ? 'border-slate-800 bg-slate-900' : 'border-pink-100/50 bg-gradient-to-r from-pink-50/40 via-white to-purple-50/30'
      }`}>
        <div className="flex items-center gap-3">
          <button onClick={onToggleNoteList} className={`p-2.5 rounded-xl transition-all cursor-pointer ${isDark ? 'text-slate-400 hover:text-pink-400 hover:bg-slate-800' : 'text-slate-400 hover:text-pink-600 hover:bg-pink-50/60'}`}>
            {isNoteListOpen ? <SidebarClose size={20} /> : <Menu size={20} />}
          </button>

          <div className={`flex items-center gap-1.5 p-1.5 rounded-2xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-pink-100/40 border-pink-200/20'}`}>
            <button onClick={() => setTool('text')} className={`p-2.5 rounded-xl transition-all cursor-pointer ${tool === 'text' ? (isDark ? 'text-pink-400 bg-slate-900 shadow-md' : 'text-pink-600 bg-white shadow-xs') : 'text-slate-400'}`}>
              <Type size={18} />
            </button>
            <button onClick={() => fileInputRef.current.click()} className="p-2.5 text-slate-400 hover:text-pink-500 rounded-xl transition-all cursor-pointer">
              <Paperclip size={18} />
            </button>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="application/pdf,image/*" />

            <div className={`h-5 w-px mx-1.5 ${isDark ? 'bg-slate-700' : 'bg-pink-200/60'}`} />

            <div className="relative group">
              <button onClick={() => setTool('pen')} style={{ color: tool === 'pen' ? penColor : undefined }} className={`p-2.5 rounded-xl transition-all cursor-pointer ${tool === 'pen' ? (isDark ? 'bg-slate-900 shadow-md' : 'bg-white shadow-xs') : 'text-slate-400'}`}>
                <Pencil size={18} />
              </button>
              {tool === 'pen' && (
                <div className={`absolute top-12 left-0 p-2 rounded-xl shadow-lg border flex gap-1.5 z-50 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-pink-100'}`}>
                  {penColors.map(item => (
                    <button key={item.color} onClick={() => setPenColor(item.color)} style={{ backgroundColor: item.color }} className={`w-6 h-6 rounded-lg transition-transform hover:scale-110 cursor-pointer ${penColor === item.color ? 'ring-2 ring-offset-1 ring-pink-400' : ''}`} />
                  ))}
                </div>
              )}
            </div>

            <button onClick={() => setTool('highlighter')} className={`p-2.5 rounded-xl transition-all cursor-pointer ${tool === 'highlighter' ? 'text-amber-500 bg-white shadow-xs' : 'text-slate-400'}`}>
              <Highlighter size={18} />
            </button>
            <button onClick={() => setTool('eraser')} className={`p-2.5 rounded-xl transition-all cursor-pointer ${tool === 'eraser' ? 'text-rose-500 bg-white shadow-xs' : 'text-slate-400'}`}>
              <Eraser size={18} />
            </button>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-4">
          <button 
            onClick={onToggleTheme}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
              isDark ? 'bg-slate-800 border-slate-700 text-amber-400 hover:text-amber-300' : 'bg-slate-50 border-slate-200/60 text-slate-500 hover:text-slate-800'
            }`}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <span className={`text-xs font-bold tracking-widest px-3 py-1 rounded-xl ${isDark ? 'bg-slate-800 text-slate-400 border border-slate-700' : 'bg-pink-50 border border-pink-100 text-pink-400'}`}>{note.date}</span>
          <button onClick={() => onDelete(note.id)} className="text-slate-400 hover:text-rose-400 p-2.5 rounded-xl transition-all cursor-pointer">
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {/* Workspace Content */}
      <div className={`flex-1 overflow-y-auto p-8 flex flex-col items-center w-full ${isDark ? 'bg-slate-950' : 'bg-gradient-to-b from-pink-50/20 via-white to-purple-50/10'}`}>
        <div className={`w-full max-w-2xl rounded-2xl border p-4 mb-4 flex flex-col shadow-xs ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white/60 backdrop-blur-xs border-pink-100/40'}`}>
          <button onClick={() => setIsHeaderExpanded(!isHeaderExpanded)} className={`flex items-center justify-between text-xs font-bold tracking-wider uppercase transition-colors cursor-pointer select-none ${isDark ? 'text-slate-400' : 'text-pink-500/80'}`}>
            <span>{isHeaderExpanded ? 'Hide Note Text Details' : 'Show / Edit Note Text Content'}</span>
            {isHeaderExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {isHeaderExpanded && (
            <div className="mt-4 w-full">
              <input type="text" value={note.title || ''} onChange={(e) => onUpdate(note.id, { title: e.target.value })} className={`text-3xl font-extrabold bg-transparent outline-none w-full mb-3 tracking-tight ${isDark ? 'text-slate-100' : 'text-slate-800'}`} placeholder="Untitled Note" />
              <textarea className={`w-full h-24 outline-none text-base leading-relaxed bg-transparent resize-none border-b pb-3 ${isDark ? 'text-slate-300 border-slate-800' : 'text-slate-600 border-pink-50/60'}`} value={note.content || ''} onChange={(e) => onUpdate(note.id, { content: e.target.value })} placeholder="Write down some thoughts here..." disabled={tool !== 'text'} />
            </div>
          )}
        </div>

        {/* Canvases wrapper */}
        <div ref={containerRef} className="w-full max-w-2xl max-h-[650px] overflow-y-auto space-y-6 rounded-2xl p-2">
          {(pageDimensions || []).map(({ width, height, pageIndex }) => (
            <div key={`page-wrapper-${pageIndex}`} style={{ width: width || 650, height: height || 450 }} className={`relative border shadow-xl rounded-2xl mx-auto overflow-hidden flex-shrink-0 bg-white ${isDark ? 'border-slate-800 shadow-none' : 'border-pink-100/60 shadow-pink-100/10'}`}>
              {note.attachmentUrl && note.attachmentType === 'image' && pageIndex === 1 && ( <img src={note.attachmentUrl} alt="Element Layer" className="w-full h-full object-contain pointer-events-none" /> )}
              
              {note.attachmentType === 'pdf' && ( 
                <canvas 
                  ref={el => pdfCanvasRefs.current[pageIndex - 1] = el} 
                  width={width || 650} 
                  height={height || 450} 
                  className="absolute top-0 left-0 z-0 pointer-events-none" 
                /> 
              )}
              
              <canvas 
                ref={el => canvasRefs.current[pageIndex - 1] = el} 
                width={width || 650} 
                height={height || 450} 
                onMouseDown={(e) => startDrawing(e, pageIndex - 1)} 
                onMouseMove={(e) => draw(e, pageIndex - 1)} 
                onMouseUp={() => stopDrawing(pageIndex - 1)} 
                onMouseLeave={() => stopDrawing(pageIndex - 1)} 
                className={`absolute top-0 left-0 transition-all ${tool !== 'text' ? 'cursor-crosshair z-10 bg-transparent' : 'pointer-events-none z-0'}`} 
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}