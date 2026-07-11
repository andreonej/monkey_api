import React, { useState, useEffect } from 'react';

export default function PromptDialog({ isOpen, title, message, defaultValue = '', placeholder = '', onConfirm, onCancel, confirmText = 'Save', cancelText = 'Cancel' }) {
  const [value, setValue] = useState(defaultValue);

  useEffect(() => {
    if (isOpen) {
      setValue(defaultValue);
    }
  }, [isOpen, defaultValue]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (value.trim()) {
      onConfirm(value.trim());
    }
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
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9000,
      }}
      onClick={onCancel}
    >
      <form
        onSubmit={handleSubmit}
        className="modal-content animate-fadeIn"
        style={{
          width: '400px',
          maxWidth: '90vw',
          background: 'var(--bg-primary, #0f0f15)',
          border: '1px solid var(--border-default, #1f1f2e)',
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
          {title}
        </h3>
        {message && (
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {message}
          </p>
        )}
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          style={{
            width: '100%',
            padding: '8px 12px',
            background: 'var(--bg-input, #1e1e2f)',
            border: '1px solid var(--border-subtle, #2f2f4a)',
            borderRadius: '6px',
            color: 'var(--text-primary, #ffffff)',
            fontSize: '0.88rem',
            outline: 'none',
          }}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
            onClick={onCancel}
          >
            {cancelText}
          </button>
          <button
            type="submit"
            className="btn"
            disabled={!value.trim()}
            style={{
              padding: '8px 16px',
              fontSize: '0.85rem',
              background: 'var(--accent-primary, #6366f1)',
              color: '#ffffff',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              opacity: value.trim() ? 1 : 0.5,
            }}
          >
            {confirmText}
          </button>
        </div>
      </form>
    </div>
  );
}
