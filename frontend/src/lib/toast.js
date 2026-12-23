/**
 * Toast notification utility
 * Provides consistent toast notifications across the application
 */

let toastContainer = null;

/**
 * Initialize toast container if it doesn't exist
 */
const initializeToastContainer = () => {
  if (toastContainer) return;

  toastContainer = document.createElement('div');
  toastContainer.id = 'toast-container';
  toastContainer.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 9999;
    pointer-events: none;
  `;
  document.body.appendChild(toastContainer);
};

/**
 * Create and display a toast notification
 */
export const showToast = (message, options = {}) => {
  const {
    type = 'info', // 'success', 'error', 'warning', 'info'
    duration = 4000,
    title = null,
    action = null,
    details = null
  } = options;

  initializeToastContainer();

  const toast = document.createElement('div');
  const toastId = `toast-${Date.now()}`;
  toast.id = toastId;

  // Color scheme based on type
  const colorScheme = {
    success: {
      bg: '#d1fae5',
      border: '#10b981',
      icon: '✓',
      text: '#047857'
    },
    error: {
      bg: '#fee2e2',
      border: '#ef4444',
      icon: '✕',
      text: '#991b1b'
    },
    warning: {
      bg: '#fef3c7',
      border: '#f59e0b',
      icon: '!',
      text: '#92400e'
    },
    info: {
      bg: '#dbeafe',
      border: '#3b82f6',
      icon: 'ⓘ',
      text: '#1e40af'
    }
  };

  const colors = colorScheme[type] || colorScheme.info;

  let detailsHtml = '';
  if (details && Array.isArray(details)) {
    detailsHtml = `
      <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid ${colors.border}; font-size: 13px; opacity: 0.9;">
        ${details.map(d => `<div style="margin: 4px 0;">• ${d.field}: ${d.message}</div>`).join('')}
      </div>
    `;
  }

  const actionHtml = action ? `
    <button onclick="document.getElementById('${toastId}').remove();" style="
      margin-left: 12px;
      padding: 6px 12px;
      background: ${colors.border};
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
    ">${action}</button>
  ` : '';

  toast.innerHTML = `
    <div style="
      background: ${colors.bg};
      border-left: 4px solid ${colors.border};
      padding: 16px;
      border-radius: 6px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      pointer-events: all;
      min-width: 300px;
      max-width: 500px;
      animation: slideIn 0.3s ease-out;
    ">
      <div style="display: flex; justify-content: space-between; align-items: flex-start;">
        <div style="flex: 1;">
          <div style="display: flex; align-items: center;">
            <span style="
              font-size: 20px;
              margin-right: 12px;
              color: ${colors.border};
            ">${colors.icon}</span>
            ${title ? `<span style="font-weight: 600; color: ${colors.text};">${title}</span>` : ''}
          </div>
          <div style="
            color: ${colors.text};
            margin-top: ${title ? '8px' : '0'};
            font-size: 14px;
            line-height: 1.5;
          ">
            ${message}
          </div>
          ${detailsHtml}
        </div>
        <button onclick="document.getElementById('${toastId}').remove();" style="
          background: none;
          border: none;
          font-size: 20px;
          color: ${colors.border};
          cursor: pointer;
          margin-left: 12px;
          opacity: 0.7;
          transition: opacity 0.2s;
        "
        onmouseover="this.style.opacity='1'"
        onmouseout="this.style.opacity='0.7'"
        >×</button>
      </div>
      ${actionHtml}
    </div>
    <style>
      @keyframes slideIn {
        from {
          transform: translateX(400px);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
      @keyframes slideOut {
        from {
          transform: translateX(0);
          opacity: 1;
        }
        to {
          transform: translateX(400px);
          opacity: 0;
        }
      }
    </style>
  `;

  toastContainer.appendChild(toast);

  // Auto-remove toast after duration
  if (duration > 0) {
    setTimeout(() => {
      toast.style.animation = 'slideOut 0.3s ease-out';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  return toastId;
};

/**
 * Show success toast
 */
export const successToast = (message, options = {}) => {
  return showToast(message, { ...options, type: 'success' });
};

/**
 * Show error toast
 */
export const errorToast = (message, options = {}) => {
  return showToast(message, { ...options, type: 'error' });
};

/**
 * Show warning toast
 */
export const warningToast = (message, options = {}) => {
  return showToast(message, { ...options, type: 'warning' });
};

/**
 * Show info toast
 */
export const infoToast = (message, options = {}) => {
  return showToast(message, { ...options, type: 'info' });
};

/**
 * Remove all toasts
 */
export const clearAllToasts = () => {
  if (toastContainer) {
    toastContainer.innerHTML = '';
  }
};

/**
 * Remove specific toast
 */
export const removeToast = (toastId) => {
  const toast = document.getElementById(toastId);
  if (toast) {
    toast.style.animation = 'slideOut 0.3s ease-out';
    setTimeout(() => toast.remove(), 300);
  }
};
