import React from 'react';

export default function AnnotationLayer({ annotations, viewport, scale }) {
  if (!annotations.length) return null;

  return (
    <div 
      className="annotation-layer"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: viewport.width,
        height: viewport.height,
        pointerEvents: 'none',
        zIndex: 10
      }}
    >
      {annotations.map((ann) => (
        <div key={ann.id}>
          {ann.rects.map((rect, idx) => (
            <div
              key={idx}
              className={`annotation-marker ${ann.type}`}
              style={{
                position: 'absolute',
                left: rect.left,
                top: rect.top,
                width: rect.width,
                height: rect.height,
                backgroundColor: ann.type === 'highlight' ? ann.color || '#facc15' : 'transparent',
                borderBottom: ann.type === 'underline' ? `2px solid ${ann.color || '#3b82f6'}` : 'none',
                opacity: 0.4,
                pointerEvents: 'auto',
                cursor: 'pointer'
              }}
              title={ann.content || ann.text}
            />
          ))}
        </div>
      ))}
    </div>
  );
}