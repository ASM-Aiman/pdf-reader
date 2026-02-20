import React from 'react';
import { Minus, Square, X } from 'lucide-react';

export default function TitleBar() {
  return (
    <div className="titlebar">
      <div className="titlebar-drag-region">
        <span className="app-title">Lumin PDF Reader</span>
      </div>
      <div className="window-controls">
        <button onClick={() => window.electronAPI.minimizeWindow()} className="win-btn">
          <Minus size={14} />
        </button>
        <button onClick={() => window.electronAPI.maximizeWindow()} className="win-btn">
          <Square size={12} />
        </button>
        <button onClick={() => window.electronAPI.closeWindow()} className="win-btn close">
          <X size={14} />
        </button>
      </div>
    </div>
  );
}