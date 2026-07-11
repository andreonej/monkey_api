import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

/** Icon per toast type */
const ICONS = {
  success: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  error: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  ),
  warning: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  info: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  ),
};

/** CSS variables per toast type — uses theme tokens so dark/light adapt automatically */
const TYPE_STYLES = {
  success: {
    iconColor: 'var(--status-success, #00b894)',
    borderColor: 'var(--status-success, #00b894)',
    iconBg: 'var(--status-success-bg, rgba(0,184,148,0.12))',
  },
  error: {
    iconColor: 'var(--status-error, #ff7675)',
    borderColor: 'var(--status-error, #ff7675)',
    iconBg: 'var(--status-error-bg, rgba(255,118,117,0.12))',
  },
  warning: {
    iconColor: 'var(--status-warning, #fdcb6e)',
    borderColor: 'var(--status-warning, #fdcb6e)',
    iconBg: 'var(--status-warning-bg, rgba(253,203,110,0.12))',
  },
  info: {
    iconColor: 'var(--accent-primary, #7c6cf0)',
    borderColor: 'var(--accent-primary, #7c6cf0)',
    iconBg: 'var(--accent-primary-15, rgba(124,108,240,0.12))',
  },
};

function Toast({ toast, onRemove }) {
  const s = TYPE_STYLES[toast.type] || TYPE_STYLES.info;

  return (
    <div
      onClick={() => onRemove(toast.id)}
      style={{
        pointerEvents: 'auto',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px 16px',
        borderRadius: '10px',
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border-default)',
        borderLeft: `3px solid ${s.borderColor}`,
        boxShadow: 'var(--shadow-lg)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        cursor: 'pointer',
        animation: 'toastSlideIn 0.22s var(--transition-spring)',
        minWidth: '260px',
        maxWidth: '380px',
      }}
    >
      {/* Icon bubble */}
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '28px',
          height: '28px',
          borderRadius: '6px',
          background: s.iconBg,
          color: s.iconColor,
          flexShrink: 0,
        }}
      >
        {ICONS[toast.type] || ICONS.info}
      </span>

      {/* Message */}
      <span
        style={{
          flex: 1,
          fontSize: '0.84rem',
          fontWeight: 500,
          color: 'var(--text-primary)',
          lineHeight: 1.4,
        }}
      >
        {toast.message}
      </span>

      {/* Dismiss */}
      <span
        style={{
          color: 'var(--text-tertiary)',
          fontSize: '0.75rem',
          lineHeight: 1,
          flexShrink: 0,
          opacity: 0.7,
        }}
      >
        ✕
      </span>
    </div>
  );
}

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info', duration = 3000) => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Toast animation */}
      <style>{`
        @keyframes toastSlideIn {
          from { opacity: 0; transform: translateY(12px) scale(0.96); }
          to   { opacity: 1; transform: translateY(0)    scale(1); }
        }
      `}</style>

      <div
        className="toast-container"
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          zIndex: 9999,
          pointerEvents: 'none',
        }}
      >
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onRemove={removeToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
