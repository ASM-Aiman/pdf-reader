import React, { useState } from 'react';
import { Trash2, MessageCircle, Search, ChevronRight, Highlighter, Underline, StickyNote } from 'lucide-react';
import { format } from 'date-fns';

export default function AnnotationSidebar({ annotations, currentPage, onDelete, onNavigateToPage }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const filteredAnnotations = annotations.filter(ann => 
    ann.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (ann.content && ann.content.toLowerCase().includes(searchTerm.toLowerCase()))
  ).sort((a, b) => a.page - b.page || new Date(a.createdAt) - new Date(b.createdAt));

  const getIcon = (type) => {
    switch(type) {
      case 'highlight': return <Highlighter size={12} />;
      case 'underline': return <Underline size={12} />;
      case 'note': return <StickyNote size={12} />;
      default: return null;
    }
  };

  const handleItemClick = (ann) => {
    if (expandedId === ann.id) {
      setExpandedId(null);
    } else {
      setExpandedId(ann.id);
      onNavigateToPage(ann.page);
    }
  };

  return (
    <div className="annotation-sidebar">
      <div className="sidebar-header">
        <h3>Annotations</h3>
        <span className="count-badge">{annotations.length}</span>
      </div>

      <div className="search-box">
        <Search size={14} />
        <input 
          type="text" 
          placeholder="Search annotations..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="annotations-list">
        {filteredAnnotations.length === 0 ? (
          <div className="empty-annotations">
            <MessageCircle size={32} opacity={0.3} />
            <p>No annotations yet</p>
            <small>Select text and use the toolbar to highlight or comment</small>
          </div>
        ) : (
          filteredAnnotations.map((ann) => (
            <div 
              key={ann.id} 
              className={`annotation-item ${ann.page === currentPage ? 'current' : ''} ${expandedId === ann.id ? 'expanded' : ''}`}
              onClick={() => handleItemClick(ann)}
            >
              <div className="annotation-header">
                <div className="annotation-type">
                  <div 
                    className="type-indicator" 
                    style={{ backgroundColor: ann.color || '#666' }}
                  >
                    {getIcon(ann.type)}
                  </div>
                  <span className="page-num">Page {ann.page}</span>
                </div>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(ann.id);
                  }}
                  className="delete-btn"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              
              <div className="annotation-text">
                "{ann.text.substring(0, 100)}{ann.text.length > 100 ? '...' : ''}"
              </div>

              {ann.content && (
                <div className="annotation-comment">
                  <ChevronRight size={12} className={expandedId === ann.id ? 'rotated' : ''} />
                  {ann.content}
                </div>
              )}

              <div className="annotation-date">
                {format(new Date(ann.createdAt), 'MMM d, yyyy')}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}