import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, 
  Highlighter, MessageSquare, Underline, Headphones, BookOpen 
} from 'lucide-react';
import PdfViewer, { HIGHLIGHT_COLORS, UNDERLINE_COLORS } from './PdfViewer';
import AnnotationSidebar from './AnnotationSidebar';
import { getBook, updateBook, getAnnotations, addAnnotation, deleteAnnotation } from '../store/db';

export default function ReaderView() {
  const { bookId } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [scale, setScale] = useState(1.2);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [annotations, setAnnotations] = useState([]);
  const [activeTool, setActiveTool] = useState('cursor');
  const [activeColor, setActiveColor] = useState({
    highlight: HIGHLIGHT_COLORS[0],
    underline: UNDERLINE_COLORS[0]
  });

  useEffect(() => {
    const loadBook = async () => {
      const bookData = await getBook(bookId);
      if (bookData) {
        setBook(bookData);
        setCurrentPage(bookData.currentPage || 1);
        const anns = await getAnnotations(bookId);
        setAnnotations(anns);
      }
    };
    loadBook();
  }, [bookId]);

  useEffect(() => {
    if (book) updateBook(bookId, { currentPage });
  }, [currentPage, book, bookId]);

  const handleAddAnnotation = async (annotation) => {
    const newAnn = { id: Date.now().toString(), bookId, ...annotation };
    await addAnnotation(newAnn);
    setAnnotations(prev => [...prev, newAnn]);
  };

  const handleDeleteAnnotation = async (id) => {
    await deleteAnnotation(id);
    setAnnotations(prev => prev.filter(a => a.id !== id));
  };

  const handleNavigateToPage = (pageNum) => {
    setCurrentPage(pageNum);
  };

  const toggleTool = (tool) => {
    setActiveTool(activeTool === tool ? 'cursor' : tool);
  };

  const handlePageNav = (direction) => {
    if (direction === 'next' && currentPage < totalPages) {
      setCurrentPage(prev => prev + 1);
    } else if (direction === 'prev' && currentPage > 1) {
      setCurrentPage(prev => prev - 1);
    }
  };

  // Jump to page input
  const [jumpPage, setJumpPage] = useState('');
  const handleJump = (e) => {
    e.preventDefault();
    const page = parseInt(jumpPage);
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      setJumpPage('');
    }
  };

  if (!book) return <div className="loading-screen">Loading Book...</div>;

  return (
    <div className="reader-view">
      <div className="reader-toolbar">
        <button onClick={() => navigate('/')} className="tool-btn"><ArrowLeft size={18} /></button>
        <div className="toolbar-divider" />
        
        <div className="page-controls">
          <button onClick={() => handlePageNav('prev')} disabled={currentPage <= 1} className="tool-btn">
            <ChevronLeft size={18} />
          </button>
          
          <form onSubmit={handleJump} className="page-input-form">
            <input 
              type="number" 
              min={1} 
              max={totalPages} 
              value={jumpPage || currentPage} 
              onChange={(e) => setJumpPage(e.target.value)}
              className="page-input"
            />
            <span className="page-total">/ {totalPages}</span>
          </form>
          
          <button onClick={() => handlePageNav('next')} disabled={currentPage >= totalPages} className="tool-btn">
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="toolbar-divider" />
        
        <div className="zoom-controls">
          <button onClick={() => setScale(s => Math.max(0.5, s - 0.1))} className="tool-btn"><ZoomOut size={18} /></button>
          <span className="zoom-level">{Math.round(scale * 100)}%</span>
          <button onClick={() => setScale(s => Math.min(3, s + 0.1))} className="tool-btn"><ZoomIn size={18} /></button>
        </div>

        <div className="toolbar-divider" />

        <div className="annotation-tools">
          <button onClick={() => toggleTool('dictionary')} className={`tool-btn ${activeTool === 'dictionary' ? 'active' : ''}`} title="Dictionary">
            <BookOpen size={18} color={activeTool === 'dictionary' ? '#60a5fa' : 'currentColor'} />
          </button>

          <button onClick={() => toggleTool('read')} className={`tool-btn ${activeTool === 'read' ? 'active' : ''}`} title="Read Aloud">
            <Headphones size={18} color={activeTool === 'read' ? '#f472b6' : 'currentColor'} />
          </button>

          <button onClick={() => toggleTool('highlight')} className={`tool-btn ${activeTool === 'highlight' ? 'active' : ''}`} title="Highlight">
            <Highlighter size={18} color={activeTool === 'highlight' ? activeColor.highlight.value : 'currentColor'} />
          </button>
          
          {activeTool === 'highlight' && (
            <div className="color-picker-popover">
              {HIGHLIGHT_COLORS.map((color) => (
                <button key={color.value} className={`color-dot ${activeColor.highlight.value === color.value ? 'active' : ''}`} 
                  style={{ backgroundColor: color.value }} onClick={() => setActiveColor(prev => ({ ...prev, highlight: color }))} />
              ))}
            </div>
          )}

          <button onClick={() => toggleTool('underline')} className={`tool-btn ${activeTool === 'underline' ? 'active' : ''}`} title="Underline">
            <Underline size={18} color={activeTool === 'underline' ? activeColor.underline.value : 'currentColor'} />
          </button>

          {activeTool === 'underline' && (
            <div className="color-picker-popover">
              {UNDERLINE_COLORS.map((color) => (
                <button key={color.value} className={`color-dot ${activeColor.underline.value === color.value ? 'active' : ''}`} 
                  style={{ backgroundColor: color.value }} onClick={() => setActiveColor(prev => ({ ...prev, underline: color }))} />
              ))}
            </div>
          )}

          <button onClick={() => toggleTool('note')} className={`tool-btn ${activeTool === 'note' ? 'active' : ''}`} title="Add Note">
            <MessageSquare size={18} color={activeTool === 'note' ? '#10b981' : 'currentColor'} />
          </button>
        </div>
      </div>

      <div className="reader-content">
        <div className="pdf-container" style={{ overflow: 'hidden', flex: 1 }}>
          <PdfViewer 
            filePath={book.path}
            scale={scale}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            setTotalPages={setTotalPages}
            annotations={annotations}
            onAddAnnotation={handleAddAnnotation}
            activeTool={activeTool}
            activeColor={activeColor}
          />
        </div>
        
        <AnnotationSidebar 
          annotations={annotations}
          currentPage={currentPage}
          onDelete={handleDeleteAnnotation}
          onNavigateToPage={handleNavigateToPage}
        />
      </div>
    </div>
  );
}