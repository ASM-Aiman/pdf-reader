import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.entry';
import { Headphones, X, Play, Pause, Volume2, BookOpen, Sparkles } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const HIGHLIGHT_COLORS = [
  { name: 'Yellow', value: '#facc15', bg: 'rgba(250, 204, 21, 0.25)' },
  { name: 'Green', value: '#4ade80', bg: 'rgba(74, 222, 128, 0.25)' },
  { name: 'Blue', value: '#60a5fa', bg: 'rgba(96, 165, 250, 0.25)' },
  { name: 'Pink', value: '#f472b6', bg: 'rgba(244, 114, 182, 0.25)' },
  { name: 'Purple', value: '#a78bfa', bg: 'rgba(167, 139, 250, 0.25)' },
  { name: 'Orange', value: '#fb923c', bg: 'rgba(251, 146, 60, 0.25)' },
];

const UNDERLINE_COLORS = [
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Red', value: '#ef4444' },
  { name: 'Green', value: '#10b981' },
  { name: 'Purple', value: '#8b5cf6' },
  { name: 'Orange', value: '#f97316' },
];

// Dictionary Popup Component
const DictionaryPopup = ({ word, position, onClose }) => {
  const [definition, setDefinition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDefinition = async () => {
      try {
        const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word.toLowerCase()}`);
        if (!response.ok) throw new Error('Word not found');
        const data = await response.json();
        setDefinition(data[0]);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchDefinition();
  }, [word]);

  const adjustedX = Math.min(position.x + 20, window.innerWidth - 300);
  const adjustedY = Math.min(position.y + 20, window.innerHeight - 250);

  return (
    <div className="dictionary-popup" style={{ left: adjustedX, top: adjustedY }}>
      <div className="dictionary-header">
        <BookOpen size={16} />
        <span>Dictionary</span>
        <button onClick={onClose} className="dict-close"><X size={14} /></button>
      </div>
      <div className="dictionary-content">
        {loading ? (
          <div className="dict-loading"><Sparkles size={16} className="sparkle" /><span>Looking up "{word}"...</span></div>
        ) : error ? (
          <div className="dict-error"><p>No definition found for "{word}"</p></div>
        ) : (
          <>
            <div className="dict-word">{definition.word}</div>
            {definition.phonetic && <div className="dict-phonetic">{definition.phonetic}</div>}
            {definition.meanings?.slice(0, 2).map((meaning, idx) => (
              <div key={idx} className="dict-meaning">
                <div className="dict-pos">{meaning.partOfSpeech}</div>
                <ul>{meaning.definitions.slice(0, 2).map((def, i) => <li key={i}>{def.definition}</li>)}</ul>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
};

// Audio Reader Component
const AudioReader = ({ text, onClose, onComplete }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [rate, setRate] = useState(1);
  const [voice, setVoice] = useState(null);
  const [voices, setVoices] = useState([]);
  const utteranceRef = useRef(null);

  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      setVoices(availableVoices);
      const femaleVoice = availableVoices.find(v => 
        v.name.includes('Female') || v.name.includes('Samantha') || v.name.includes('Victoria') ||
        v.name.includes('Karen') || v.name.includes('Moira') || v.name.includes('Tessa') ||
        (v.lang.startsWith('en') && v.name.includes('Google')) ||
        v.name.includes('Microsoft Zira') || v.name.includes('Microsoft Anna')
      ) || availableVoices.find(v => v.lang.startsWith('en')) || availableVoices[0];
      setVoice(femaleVoice);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  useEffect(() => {
    if (!window.speechSynthesis || !voice) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.rate = rate;
    utterance.pitch = 1.1;
    utterance.volume = 1;
    utterance.onboundary = (event) => setProgress((event.charIndex / text.length) * 100);
    utterance.onend = () => { setIsPlaying(false); onComplete?.(); };
    utterance.onerror = () => setIsPlaying(false);
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
    setIsPlaying(true);
    return () => window.speechSynthesis.cancel();
  }, [text, rate, voice, onComplete]);

  const togglePlay = () => {
    if (isPlaying) { window.speechSynthesis.pause(); setIsPlaying(false); }
    else { window.speechSynthesis.resume(); setIsPlaying(true); }
  };

  const handleRateChange = (newRate) => {
    setRate(newRate);
    if (utteranceRef.current) {
      window.speechSynthesis.cancel();
      const newUtterance = new SpeechSynthesisUtterance(text);
      newUtterance.voice = voice;
      newUtterance.rate = newRate;
      newUtterance.pitch = 1.1;
      newUtterance.onboundary = (event) => setProgress((event.charIndex / text.length) * 100);
      newUtterance.onend = () => { setIsPlaying(false); onComplete?.(); };
      utteranceRef.current = newUtterance;
      window.speechSynthesis.speak(newUtterance);
      setIsPlaying(true);
    }
  };

  const cycleVoice = () => {
    const currentIndex = voices.findIndex(v => v === voice);
    const nextVoice = voices[(currentIndex + 1) % voices.length];
    setVoice(nextVoice);
    if (utteranceRef.current) {
      window.speechSynthesis.cancel();
      const newUtterance = new SpeechSynthesisUtterance(text);
      newUtterance.voice = nextVoice;
      newUtterance.rate = rate;
      newUtterance.pitch = nextVoice.name.includes('Male') ? 0.9 : 1.1;
      newUtterance.onboundary = (event) => setProgress((event.charIndex / text.length) * 100);
      newUtterance.onend = () => { setIsPlaying(false); onComplete?.(); };
      utteranceRef.current = newUtterance;
      window.speechSynthesis.speak(newUtterance);
      setIsPlaying(true);
    }
  };

  return (
    <div className="audio-reader-panel">
      <div className="audio-reader-header">
        <div className="audio-reader-title">
          <Headphones size={18} />
          <span>Audio Reader</span>
          <span className="voice-badge" onClick={cycleVoice}>
            {voice?.name.includes('Female') || voice?.name.includes('Samantha') ? '♀' : '♂'} {voice?.name?.split(' ')[0] || 'Default'}
          </span>
        </div>
        <button onClick={onClose} className="audio-reader-close"><X size={16} /></button>
      </div>
      <div className="audio-reader-content">
        <div className="audio-text-preview">"{text.substring(0, 120)}{text.length > 120 ? '...' : ''}"</div>
        <div className="audio-progress">
          <div className="audio-progress-bar" style={{ width: `${progress}%` }} />
          <div className="audio-progress-glow" style={{ left: `${progress}%` }} />
        </div>
        <div className="audio-controls">
          <button className="audio-play-btn" onClick={togglePlay}>
            {isPlaying ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <div className="audio-rate-controls">
            {[0.5, 1, 1.5, 2].map(speed => (
              <button key={speed} className={`audio-rate-btn ${rate === speed ? 'active' : ''}`} onClick={() => handleRateChange(speed)}>
                {speed}x
              </button>
            ))}
          </div>
          <Volume2 size={18} className="audio-icon" />
        </div>
      </div>
    </div>
  );
};

// Single Page Component - Only renders current page
const PdfPage = React.memo(({ 
  pageNum, 
  pdfDoc, 
  scale, 
  annotations, 
  activeTool, 
  onAddAnnotation, 
  activeColor,
  onTextSelectForAudio 
}) => {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [viewport, setViewport] = useState(null);
  const [isRendered, setIsRendered] = useState(false);
  const [liveSelection, setLiveSelection] = useState(null);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [pendingNote, setPendingNote] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [dictWord, setDictWord] = useState(null);
  const [dictPosition, setDictPosition] = useState({ x: 0, y: 0 });
  const [hoveredWord, setHoveredWord] = useState(null);

  const currentHighlightColor = activeColor?.highlight || HIGHLIGHT_COLORS[0];
  const currentUnderlineColor = activeColor?.underline || UNDERLINE_COLORS[0];

  useEffect(() => {
    let isMounted = true;
    
    const render = async () => {
      if (!pdfDoc || !canvasRef.current) return;
      
      try {
        const page = await pdfDoc.getPage(pageNum);
        const vp = page.getViewport({ scale });
        
        if (!isMounted) return;
        setViewport(vp);
        
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        canvas.height = vp.height;
        canvas.width = vp.width;

        await page.render({ canvasContext: context, viewport: vp }).promise;
        if (!isMounted) return;

        const textLayerDiv = document.createElement('div');
        textLayerDiv.className = 'textLayer';
        textLayerDiv.style.cssText = `position: absolute; left: 0; top: 0; width: ${vp.width}px; height: ${vp.height}px;`;
        
        if (containerRef.current) {
          const oldTextLayer = containerRef.current.querySelector('.textLayer');
          if (oldTextLayer) oldTextLayer.remove();
          containerRef.current.appendChild(textLayerDiv);
          
          const textContent = await page.getTextContent();
          await pdfjsLib.renderTextLayer({
            textContentSource: textContent,
            container: textLayerDiv,
            viewport: vp,
            textDivs: []
          }).promise;

          if (activeTool === 'dictionary') {
            textLayerDiv.addEventListener('dblclick', handleDoubleClick);
          }
        }
        setIsRendered(true);
      } catch (err) {
        console.error('Error rendering page:', err);
      }
    };

    render();
    return () => { isMounted = false; };
  }, [pdfDoc, pageNum, scale, activeTool]);

 const handleDoubleClick = useCallback((e) => {
  e.preventDefault();
  e.stopPropagation();
  
  const textLayer = containerRef.current?.querySelector('.textLayer');
  if (!textLayer) return;

  // Get the element at click position
  const element = document.elementFromPoint(e.clientX, e.clientY);
  if (!element || !textLayer.contains(element)) return;

  let textNode = null;
  let offset = 0;
  
  // Find text node and exact character position
  if (element.nodeType === Node.TEXT_NODE) {
    textNode = element;
    const range = document.createRange();
    for (let i = 0; i < element.textContent.length; i++) {
      range.setStart(element, i);
      range.setEnd(element, i + 1);
      const charRect = range.getBoundingClientRect();
      if (e.clientX >= charRect.left && e.clientX <= charRect.right &&
          e.clientY >= charRect.top && e.clientY <= charRect.bottom) {
        offset = i;
        break;
      }
    }
  } else {
    // Search in child nodes
    for (const node of element.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        const range = document.createRange();
        range.selectNodeContents(node);
        const nodeRect = range.getBoundingClientRect();
        if (e.clientY >= nodeRect.top && e.clientY <= nodeRect.bottom) {
          for (let i = 0; i < node.textContent.length; i++) {
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const charRect = range.getBoundingClientRect();
            if (e.clientX >= charRect.left && e.clientX <= charRect.right) {
              textNode = node;
              offset = i;
              break;
            }
          }
          if (textNode) break;
        }
      }
    }
  }

  if (!textNode) return;

  const text = textNode.textContent;
  
  // Find word boundaries
  let start = offset;
  let end = offset;
  
  while (start > 0 && /\w/.test(text[start - 1])) start--;
  while (end < text.length && /\w/.test(text[end])) end++;
  
  const word = text.substring(start, end).replace(/[^\w\s-]/g, '').trim();
  
  if (word.length > 0) {
    // Visually select the word
    const selection = window.getSelection();
    const range = document.createRange();
    range.setStart(textNode, start);
    range.setEnd(textNode, end);
    selection.removeAllRanges();
    selection.addRange(range);
    
    setDictWord(word);
    setDictPosition({ x: e.clientX, y: e.clientY });
    
    // Clear selection after animation
    setTimeout(() => {
      window.getSelection().removeAllRanges();
    }, 300);
  }
}, []);

const handleMouseMove = useCallback((e) => {
  if (activeTool !== 'dictionary') {
    setHoveredWord(null);
    return;
  }

  const textLayer = containerRef.current?.querySelector('.textLayer');
  if (!textLayer) return;

  // Use the element specifically under the mouse
  const element = document.elementFromPoint(e.clientX, e.clientY);
  
  // VALIDATION: Ensure we actually hit a span inside our text layer
  if (!element || !textLayer.contains(element) || element === textLayer) {
    setHoveredWord(null);
    return;
  }

  const selection = window.getSelection();
  const range = document.caretRangeFromPoint(e.clientX, e.clientY);
  
  if (!range || !range.startContainer) return;

  const node = range.startContainer;
  const offset = range.startOffset;

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent;
    
    // Find word boundaries using regex
    let start = offset;
    let end = offset;
    while (start > 0 && /\w/.test(text[start - 1])) start--;
    while (end < text.length && /\w/.test(text[end])) end++;
    
    const word = text.substring(start, end).trim();
    
    if (word.length > 1) {
      const wordRange = document.createRange();
      wordRange.setStart(node, start);
      wordRange.setEnd(node, end);
      
      const wordRect = wordRange.getBoundingClientRect();
      const containerRect = containerRef.current.getBoundingClientRect();
      
      setHoveredWord({
        text: word,
        left: wordRect.left - containerRect.left,
        top: wordRect.top - containerRect.top,
        width: wordRect.width,
        height: wordRect.height
      });
    } else {
      setHoveredWord(null);
    }
  }
}, [activeTool]);

  const handleMouseLeave = useCallback(() => setHoveredWord(null), []);

  useEffect(() => {
    if (!containerRef.current || activeTool === 'cursor' || activeTool === 'dictionary') return;
    const handleSelectionChange = () => {
      const selection = window.getSelection();
      const selectedText = selection.toString().trim();
      if (!selectedText || !containerRef.current.contains(selection.anchorNode)) {
        setLiveSelection(null);
        return;
      }
      const range = selection.getRangeAt(0);
      const containerRect = containerRef.current.getBoundingClientRect();
      const rects = Array.from(range.getClientRects()).map(rect => ({
        left: Math.max(0, rect.left - containerRect.left),
        top: Math.max(0, rect.top - containerRect.top),
        width: Math.min(rect.width, containerRect.width - (rect.left - containerRect.left)),
        height: Math.min(rect.height, containerRect.height - (rect.top - containerRect.top))
      })).filter(r => r.width > 0 && r.height > 0);

      if (rects.length > 0) {
        setLiveSelection({
          rects, text: selectedText, tool: activeTool,
          color: activeTool === 'highlight' ? currentHighlightColor : 
                 activeTool === 'read' ? { bg: 'rgba(244, 114, 182, 0.3)', value: '#f472b6' } : 
                 currentUnderlineColor
        });
      }
    };
    document.addEventListener('selectionchange', handleSelectionChange);
    return () => document.removeEventListener('selectionchange', handleSelectionChange);
  }, [activeTool, currentHighlightColor, currentUnderlineColor]);

  const handleMouseUp = useCallback((e) => {
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();
    if (!selectedText || !containerRef.current) {
      setLiveSelection(null);
      return;
    }
    if (activeTool === 'dictionary' || activeTool === 'cursor') {
      setLiveSelection(null);
      return;
    }
    if (activeTool === 'read') {
      onTextSelectForAudio(selectedText);
      selection.removeAllRanges();
      setLiveSelection(null);
      return;
    }

    const range = selection.getRangeAt(0);
    const containerRect = containerRef.current.getBoundingClientRect();
    const rects = Array.from(range.getClientRects()).map(rect => ({
      left: Math.max(0, rect.left - containerRef.current.getBoundingClientRect().left),
      top: Math.max(0, rect.top - containerRef.current.getBoundingClientRect().top),
      width: Math.min(rect.width, containerRect.width - (rect.left - containerRect.left)),
      height: Math.min(rect.height, containerRect.height - (rect.top - containerRect.top))
    })).filter(r => r.width > 0 && r.height > 0);

    if (rects.length === 0) { setLiveSelection(null); return; }

    if (activeTool === 'note') {
      setPendingNote({ text: selectedText, page: pageNum, rects, color: '#10b981' });
      setShowNoteModal(true);
      setLiveSelection(null);
      return;
    }

    setIsFinalizing(true);
    setTimeout(() => {
      onAddAnnotation({
        type: activeTool, page: pageNum, text: selectedText, rects,
        color: activeTool === 'highlight' ? currentHighlightColor.value : currentUnderlineColor.value,
        bgColor: activeTool === 'highlight' ? currentHighlightColor.bg : undefined,
        createdAt: new Date().toISOString()
      });
      selection.removeAllRanges();
      setLiveSelection(null);
      setIsFinalizing(false);
    }, 150);
  }, [activeTool, pageNum, currentHighlightColor, currentUnderlineColor, onAddAnnotation, onTextSelectForAudio]);

  const handleSaveNote = () => {
    if (pendingNote && noteText.trim()) {
      onAddAnnotation({ ...pendingNote, type: 'note', content: noteText, createdAt: new Date().toISOString() });
      window.getSelection().removeAllRanges();
      setShowNoteModal(false);
      setNoteText('');
      setPendingNote(null);
    }
  };

  const pageAnnotations = annotations.filter(ann => ann.page === pageNum);

  return (
    <>
      <div
        ref={containerRef}
        className={`pdf-page-wrapper ${activeTool}`}
        onMouseUp={handleMouseUp}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        data-tool={activeTool}
        style={{ position: 'relative', width: viewport?.width || 600, height: viewport?.height || 800 }}
      >
        <canvas ref={canvasRef} style={{ display: 'block' }} />
        {!isRendered && <div className="page-loading">Loading page {pageNum}...</div>}

        {activeTool === 'dictionary' && hoveredWord && (
          <div className="dict-hover-highlight" style={{
            position: 'absolute', left: hoveredWord.left, top: hoveredWord.top,
            width: hoveredWord.width, height: hoveredWord.height, pointerEvents: 'none', zIndex: 50
          }}>
            <div className="dict-hover-word">{hoveredWord.text}</div>
          </div>
        )}

        {(liveSelection || isFinalizing) && !showNoteModal && (
          <div className="live-selection-layer">
            {(isFinalizing ? liveSelection?.rects : liveSelection?.rects)?.map((rect, idx) => (
              <div key={idx} className={`live-selection-rect ${liveSelection?.tool} ${isFinalizing ? 'finalizing' : ''}`} style={{
                left: rect.left, top: rect.top, width: rect.width, height: rect.height,
                backgroundColor: liveSelection?.tool === 'highlight' ? liveSelection?.color?.bg : 
                                 liveSelection?.tool === 'read' ? 'rgba(244, 114, 182, 0.25)' : 'transparent',
                borderBottom: liveSelection?.tool === 'underline' ? `3px solid ${liveSelection?.color?.value}` : 'none',
                boxShadow: liveSelection?.tool === 'read' ? '0 0 20px rgba(244, 114, 182, 0.5)' : 'none'
              }} />
            ))}
            {liveSelection?.tool === 'read' && !isFinalizing && (
              <div className="audio-hint"><Headphones size={14} /><span>Release to listen</span></div>
            )}
          </div>
        )}

        {viewport && (
          <div className="annotation-overlay">
            {pageAnnotations.map((ann, annIndex) => (
              <div key={ann.id} className="annotation-group" style={{ animationDelay: `${annIndex * 50}ms` }}>
                {ann.rects.map((rect, idx) => (
                  <div key={idx} className={`annotation-marker ${ann.type} entering`} style={{
                    left: rect.left, top: rect.top, width: rect.width, height: rect.height,
                    backgroundColor: ann.type === 'highlight' ? (ann.bgColor || 'rgba(250, 204, 21, 0.25)') : 
                                    ann.type === 'note' ? 'rgba(16, 185, 129, 0.1)' : 'transparent',
                    borderBottom: ann.type === 'underline' ? `3px solid ${ann.color || '#3b82f6'}` : 'none',
                    border: ann.type === 'note' ? `2px dashed ${ann.color || '#10b981'}` : 'none',
                    color: ann.color
                  }} title={ann.content || ann.text} />
                ))}
              </div>
            ))}
          </div>
        )}

        {activeTool === 'dictionary' && (
          <div className="dict-mode-indicator"><BookOpen size={16} /><span>Double-click any word to define</span></div>
        )}
      </div>

      {showNoteModal && (
        <div className="modal-overlay" onClick={() => setShowNoteModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h4>Add Comment</h4>
            <p className="modal-preview">"{pendingNote?.text?.substring(0, 50)}..."</p>
            <textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Enter your comment..." autoFocus />
            <div className="modal-actions">
              <button onClick={() => { setShowNoteModal(false); setNoteText(''); setPendingNote(null); window.getSelection().removeAllRanges(); }} className="btn-secondary">Cancel</button>
              <button onClick={handleSaveNote} className="btn-primary">Add Comment</button>
            </div>
          </div>
        </div>
      )}

      {dictWord && <DictionaryPopup word={dictWord} position={dictPosition} onClose={() => setDictWord(null)} />}
    </>
  );
});

// Main PdfViewer - Now shows only ONE page at a time
export default function PdfViewer({ 
  filePath, 
  scale, 
  currentPage, 
  setCurrentPage, 
  setTotalPages,
  annotations,
  activeTool,
  onAddAnnotation,
  activeColor
}) {
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [audioText, setAudioText] = useState(null);

  useEffect(() => {
    const loadPdf = async () => {
      if (!filePath) return;
      setIsLoading(true);
      setError(null);
      try {
        const base64Data = await window.electronAPI.readFile(filePath);
        const binaryString = atob(base64Data);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
        const loadingTask = pdfjsLib.getDocument({ data: bytes, useSystemFonts: true });
        const pdf = await loadingTask.promise;
        setPdfDoc(pdf);
        setNumPages(pdf.numPages);
        setTotalPages(pdf.numPages);
      } catch (err) {
        console.error('Error loading PDF:', err);
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
    loadPdf();
  }, [filePath, setTotalPages]);

  const handleTextSelectForAudio = (text) => setAudioText(text);

  if (error) {
    return (
      <div className="error-container">
        <div><p>Error loading PDF:</p><p className="error-detail">{error}</p></div>
      </div>
    );
  }

  return (
    <div className="pdf-viewer-wrapper" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Single Page Container - No scrolling, just current page */}
      <div className="single-page-container" style={{ 
        flex: 1, 
        overflow: 'auto', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'flex-start',
        padding: '40px',
        background: '#050505'
      }}>
        {pdfDoc && (
          <PdfPage
            key={currentPage} // Force re-render on page change
            pageNum={currentPage}
            pdfDoc={pdfDoc}
            scale={scale}
            annotations={annotations}
            activeTool={activeTool}
            onAddAnnotation={onAddAnnotation}
            activeColor={activeColor}
            onTextSelectForAudio={handleTextSelectForAudio}
          />
        )}
      </div>

      {audioText && (
        <AudioReader 
          text={audioText} 
          onClose={() => setAudioText(null)}
          onComplete={() => setTimeout(() => setAudioText(null), 2000)}
        />
      )}
    </div>
  );
}

export { HIGHLIGHT_COLORS, UNDERLINE_COLORS };