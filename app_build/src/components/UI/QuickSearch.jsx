import React, { useState, useEffect, useRef } from 'react';
import useWorkspaceStore from '../../store/workspaceStore';
import useRequestStore from '../../store/requestStore';
import { Search } from 'lucide-react';

export default function QuickSearch({ isOpen, onClose }) {
  const { projectTree } = useWorkspaceStore();
  const { openRequest } = useRequestStore();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  // Flatten the project tree recursively to find all requests
  const getRequestsList = (items) => {
    let list = [];
    for (const item of items) {
      if (item.type === 'request') {
        list.push(item);
      } else if (item.type === 'folder' && item.children) {
        list.push(...getRequestsList(item.children));
      }
    }
    return list;
  };

  const allRequests = getRequestsList(projectTree);

  // Filter requests based on query
  const filtered = allRequests.filter((req) => {
    const q = query.toLowerCase();
    return (
      req.name.toLowerCase().includes(q) ||
      (req.method && req.method.toLowerCase().includes(q))
    );
  });

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Handle arrow keys and Enter
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, filtered.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filtered.length) % Math.max(1, filtered.length));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filtered[selectedIndex]) {
          handleSelect(filtered[selectedIndex]);
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filtered, selectedIndex]);

  if (!isOpen) return null;

  const handleSelect = (req) => {
    openRequest(req);
    onClose();
  };

  return (
    <div
      className="modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '10vh',
        zIndex: 9500,
      }}
      onClick={onClose}
    >
      <div
        className="modal-content animate-fadeIn"
        style={{
          width: '600px',
          maxWidth: '92vw',
          background: 'var(--bg-primary, #0f0f15)',
          border: '1px solid var(--border-default, #1f1f2e)',
          borderRadius: '12px',
          padding: '0',
          boxShadow: '0 15px 40px rgba(0, 0, 0, 0.4)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '60vh',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '16px',
            borderBottom: '1px solid var(--border-subtle, #1e1e2e)',
          }}
        >
          <Search size={18} style={{ color: 'var(--text-tertiary, #6b7280)' }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search request by name or HTTP method..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              color: 'var(--text-primary, #ffffff)',
              fontSize: '0.95rem',
              outline: 'none',
            }}
          />
        </div>

        {/* Results List */}
        <div style={{ overflowY: 'auto', flex: 1, padding: '8px 0' }}>
          {filtered.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>
              No requests found matching "{query}"
            </div>
          ) : (
            filtered.map((req, idx) => (
              <div
                key={req.path}
                onClick={() => handleSelect(req)}
                onMouseEnter={() => setSelectedIndex(idx)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 16px',
                  cursor: 'pointer',
                  background: idx === selectedIndex ? 'var(--bg-surface-hover, rgba(255,255,255,0.05))' : 'transparent',
                  borderLeft: idx === selectedIndex ? '3px solid var(--accent-primary, #6366f1)' : '3px solid transparent',
                  transition: 'background 0.1s ease',
                }}
              >
                <span className={`method-badge ${req.method?.toLowerCase()}`} style={{ fontSize: '0.75rem', width: '48px', textAlign: 'center' }}>
                  {req.method}
                </span>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <span style={{ fontSize: '0.88rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                    {req.name}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {req.path}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '10px 16px',
            background: 'var(--bg-secondary, #07070a)',
            borderTop: '1px solid var(--border-subtle, #1e1e2e)',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px',
            fontSize: '0.75rem',
            color: 'var(--text-tertiary)',
          }}
        >
          <span>↑↓ to navigate</span>
          <span>↵ to open</span>
          <span>esc to close</span>
        </div>
      </div>
    </div>
  );
}
