import React from 'react';
import { Plus, BookOpen, Clock, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function LibraryView({ library, onImport, onOpenBook, onDeleteBook }) {
  return (
    <div className="library-view">
      <div className="library-header">
        <h1>My Library</h1>
        <button onClick={onImport} className="import-btn">
          <Plus size={18} />
          Import PDF
        </button>
      </div>

      {library.length === 0 ? (
        <div className="empty-state">
          <BookOpen size={64} opacity={0.3} />
          <p>Your library is empty</p>
          <button onClick={onImport} className="import-btn secondary">
            Import your first book
          </button>
        </div>
      ) : (
        <div className="book-grid">
          {library.map((book) => (
            <div 
              key={book.id} 
              className="book-card"
            >
              <div className="book-cover" onClick={() => onOpenBook(book)}>
                <div className="cover-placeholder">
                  <span className="file-ext">PDF</span>
                </div>
                <button 
                  className="delete-book-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteBook(book.id);
                  }}
                  title="Remove from library"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="book-info" onClick={() => onOpenBook(book)}>
                <h3 className="book-title" title={book.name}>{book.name.replace('.pdf', '')}</h3>
                <div className="book-meta">
                  <Clock size={12} />
                  <span>{formatDistanceToNow(new Date(book.lastOpened))} ago</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}