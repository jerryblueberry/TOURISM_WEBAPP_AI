"use client";
import { useState } from 'react';
import { Plus, Trash2, ChevronDown, ChevronUp, Edit3 } from 'lucide-react';
import { useFormLang, resolveLang } from '@/components/admin/FormLang';

// Helper function to get nested value
const getNestedValue = (obj, path) => {
  return path.split('.').reduce((current, key) => current?.[key], obj);
};

// Helper function to set nested value
const setNestedValue = (obj, path, value) => {
  const keys = path.split('.');
  const newObj = { ...obj };
  let current = newObj;
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (!current[keys[i]]) current[keys[i]] = {};
    current = current[keys[i]];
  }
  
  current[keys[keys.length - 1]] = value;
  return newObj;
};

export function TextInput({ 
  label, 
  name, 
  value, 
  onChange, 
  placeholder, 
  required = false, 
  type = "text",
  className = "",
  disabled = false,
  readOnly = false,
  min,
  max,
}) {
  const formLang = useFormLang();
  const view = resolveLang(formLang, { name: name, label });
  if (view.hidden) return null;
  label = view.label;
  const locked = disabled || readOnly || !onChange;
  return (
    <div className={className}>
      <label className="admin-label">
        {label} {required && <span className="text-[color:var(--admin-danger)]">*</span>}
      </label>
      <input
        type={type}
        name={name}
        value={value ?? ''}
        onChange={onChange || undefined}
        readOnly={locked}
        disabled={disabled}
        required={required}
        min={min}
        max={max}
        className="admin-input disabled:opacity-60"
        placeholder={placeholder}
      />
    </div>
  );
}

export function TextArea({ 
  label, 
  name, 
  value, 
  onChange, 
  placeholder, 
  required = false, 
  rows = 3,
  className = "" 
}) {
  const formLang = useFormLang();
  const view = resolveLang(formLang, { name: name, label });
  if (view.hidden) return null;
  label = view.label;
  return (
    <div className={className}>
      <label className="admin-label">
        {label} {required && <span className="text-[color:var(--admin-danger)]">*</span>}
      </label>
      <textarea
        name={name}
        value={value ?? ''}
        onChange={onChange || undefined}
        readOnly={!onChange}
        required={required}
        rows={rows}
        className="admin-input"
        placeholder={placeholder}
      />
    </div>
  );
}

export function SelectInput({ 
  label, 
  name, 
  value, 
  onChange, 
  options, 
  placeholder, 
  required = false,
  className = "" 
}) {
  const formLang = useFormLang();
  const view = resolveLang(formLang, { name: name, label });
  if (view.hidden) return null;
  label = view.label;
  return (
    <div className={className}>
      <label className="admin-label">
        {label} {required && <span className="text-[color:var(--admin-danger)]">*</span>}
      </label>
      <select
        name={name}
        value={value ?? ''}
        onChange={onChange || undefined}
        disabled={!onChange}
        required={required}
        className="admin-input"
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(option => (
          <option key={option.value || option} value={option.value || option}>
            {option.label || option}
          </option>
        ))}
      </select>
    </div>
  );
}

export function CheckboxInput({ 
  label, 
  name, 
  checked, 
  onChange, 
  className = "" 
}) {
  const formLang = useFormLang();
  if (formLang === 'fr') return null;
  return (
    <div className={`flex items-center ${className}`}>
      <input
        type="checkbox"
        name={name}
        checked={checked || false}
        onChange={onChange}
        className="mr-2 h-4 w-4 rounded border-[color:var(--admin-border-strong)] text-[color:var(--admin-accent)] accent-[color:var(--admin-accent)]"
      />
      <label className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)', fontWeight: 600 }}>
        {label}
      </label>
    </div>
  );
}

export function NumberInput({ 
  label, 
  name, 
  value, 
  onChange, 
  placeholder, 
  required = false, 
  min,
  max,
  step,
  className = "" 
}) {
  const formLang = useFormLang();
  const view = resolveLang(formLang, { name: name, label });
  if (view.hidden) return null;
  label = view.label;
  return (
    <div className={className}>
      <label className="admin-label">
        {label} {required && <span className="text-[color:var(--admin-danger)]">*</span>}
      </label>
      <input
        type="number"
        name={name}
        value={value || ''}
        onChange={onChange}
        required={required}
        min={min}
        max={max}
        step={step}
        className="admin-input"
        placeholder={placeholder}
      />
    </div>
  );
}

export function ArrayField({ 
  label, 
  value = [], 
  onUpdate, 
  placeholder,
  renderItem,
  addButtonText,
  className = "",
  allowEmpty = false,
  enableBulkPaste = false // New prop for bulk paste functionality
}) {
  const formLang = useFormLang();
  const view = resolveLang(formLang, { name: undefined, label });
  if (view.hidden) return null;
  label = view.label;
  const addItem = () => {
    onUpdate([...value, '']);
  };

  const removeItem = (index) => {
    if (!allowEmpty && value.length <= 1) return;
    const newValue = value.filter((_, i) => i !== index);
    onUpdate(newValue);
  };

  const updateItem = (index, newValue) => {
    const updated = [...value];
    updated[index] = newValue;
    onUpdate(updated);
  };

  const handleBulkPaste = (e) => {
    if (!enableBulkPaste) return;
    const pastedText = e.clipboardData.getData('text');
    // Check if pasted text contains commas (likely comma-separated values)
    if (pastedText.includes(',')) {
      e.preventDefault();
      const keywords = pastedText
        .split(',')
        .map(k => k.trim())
        .filter(k => k.length > 0);
      if (keywords.length > 0) {
        // Add new keywords to existing ones (avoid duplicates)
        const existing = value || [];
        const newKeywords = keywords.filter(k => !existing.includes(k));
        onUpdate([...existing, ...newKeywords]);
      }
    }
  };

  return (
    <div className={className}>
      <label className="admin-label">
        {label}
        {enableBulkPaste && (
          <span className="ml-2 font-normal text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
            (You can paste comma-separated keywords)
          </span>
        )}
      </label>
      
      {enableBulkPaste && value.length === 0 && (
        <div className="admin-callout mb-3 p-3">
          <p className="mb-2" style={{ fontSize: 'var(--admin-text-xs)' }}>
            💡 <strong>Quick Tip:</strong> Paste all keywords at once (comma-separated) in the first field, or add them one by one.
          </p>
          <textarea
            onPaste={handleBulkPaste}
            placeholder="Paste keywords here (comma-separated): chulu far east peak climbing, chulu peak climbing nepal, ..."
            className="admin-input"
            rows={3}
          />
        </div>
      )}
      
      {value.map((item, index) => (
        <div key={index} className="mb-2 flex items-center gap-2">
          {renderItem ? (
            renderItem(item, index, updateItem)
          ) : (
            <input
              type="text"
              value={item || ''}
              onChange={(e) => updateItem(index, e.target.value)}
              onPaste={enableBulkPaste && index === 0 ? handleBulkPaste : undefined}
              className="admin-input flex-1"
              placeholder={placeholder}
            />
          )}
          
          {(allowEmpty || value.length > 1) && (
            <button
              type="button"
              onClick={() => removeItem(index)}
              aria-label="Remove item"
              className="shrink-0 rounded-md p-2 text-[color:var(--admin-fg-muted)] transition-colors hover:bg-[color:var(--admin-danger-subtle)] hover:text-[color:var(--admin-danger)]"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ))}
      
      <button
        type="button"
        onClick={addItem}
        className="admin-btn admin-btn-ghost admin-btn-sm -ml-2"
      >
        <Plus className="h-4 w-4" />
        {addButtonText || `Add ${label}`}
      </button>
    </div>
  );
}

/** Read `a.b.c` from an object; falls back to a literal flat key (older saved data). */
function getByPath(obj, path) {
  if (obj == null) return undefined;
  if (Object.prototype.hasOwnProperty.call(obj, path)) return obj[path];
  return String(path)
    .split('.')
    .reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

/** Immutable set of `a.b.c`; also drops a legacy flat "a.b.c" key so data is not stored twice. */
function setByPath(obj, path, value) {
  const keys = String(path).split('.');
  const root = { ...(obj || {}) };
  if (keys.length > 1) delete root[path];
  let node = root;
  keys.slice(0, -1).forEach((key) => {
    node[key] = node[key] && typeof node[key] === 'object' && !Array.isArray(node[key]) ? { ...node[key] } : {};
    node = node[key];
  });
  node[keys[keys.length - 1]] = value;
  return root;
}

export function ObjectArrayField({ 
  label, 
  value = [], 
  onUpdate, 
  fields,
  addButtonText,
  className = ""
}) {
  const formLang = useFormLang();
  const view = resolveLang(formLang, { name: undefined, label });
  if (view.hidden) return null;
  label = view.label;
  const addItem = () => {
    let newItem = {};
    fields.forEach(field => {
      newItem = setByPath(newItem, field.name, field.type === 'checkbox' ? Boolean(field.default) : field.default || '');
    });
    onUpdate([...value, newItem]);
  };

  const removeItem = (index) => {
    const newValue = value.filter((_, i) => i !== index);
    onUpdate(newValue);
  };

  const updateItem = (index, fieldName, newValue) => {
    const updated = [...value];
    // Ensure the item exists, if not create a new object
    if (!updated[index] || typeof updated[index] !== 'object') {
      updated[index] = {};
    }
    updated[index] = setByPath(updated[index], fieldName, newValue);
    onUpdate(updated);
  };

  // Filter out null/undefined items and create a map of valid items with their original indices
  const validItemsWithIndices = (value || [])
    .map((item, originalIndex) => ({ item, originalIndex }))
    .filter(({ item }) => item !== null && item !== undefined && typeof item === 'object');

  return (
    <div className={className}>
      <label className="admin-label">
        {label}
      </label>
      
      {validItemsWithIndices.map(({ item, originalIndex }, displayIndex) => (
        <div key={originalIndex} className="mb-3 rounded-lg border border-[color:var(--admin-border)] bg-[color:var(--admin-bg)] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              {label.slice(0, -1)} {displayIndex + 1}
            </h4>
            <button
              type="button"
              onClick={() => removeItem(originalIndex)}
              aria-label="Remove item"
              className="rounded-md p-1.5 text-[color:var(--admin-fg-muted)] transition-colors hover:bg-[color:var(--admin-danger-subtle)] hover:text-[color:var(--admin-danger)]"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {fields.map(field => (
              <div key={field.name}>
                <label className="admin-label">
                  {field.label}
                </label>
                
                {field.type === 'checkbox' ? (
                  <label className="flex h-[2.5rem] cursor-pointer items-center gap-2 text-[color:var(--admin-fg)]">
                    <input
                      type="checkbox"
                      checked={getByPath(item, field.name) === true || getByPath(item, field.name) === 'true'}
                      onChange={(e) => updateItem(originalIndex, field.name, e.target.checked)}
                      className="h-4 w-4 rounded border-[color:var(--admin-border-strong)] accent-[color:var(--admin-accent)]"
                    />
                    <span style={{ fontSize: 'var(--admin-text-sm)' }}>{field.placeholder || 'Yes'}</span>
                  </label>
                ) : field.type === 'select' ? (
                  <select
                    value={getByPath(item, field.name) || ''}
                    onChange={(e) => updateItem(originalIndex, field.name, e.target.value)}
                    className="admin-input"
                  >
                    <option value="">{field.placeholder}</option>
                    {field.options.map(option => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                ) : field.type === 'textarea' ? (
                  <textarea
                    value={getByPath(item, field.name) || ''}
                    onChange={(e) => updateItem(originalIndex, field.name, e.target.value)}
                    rows={2}
                    className="admin-input"
                    placeholder={field.placeholder}
                  />
                ) : field.type === 'number' ? (
                  <input
                    type="number"
                    value={getByPath(item, field.name) ?? ''}
                    onChange={(e) =>
                      updateItem(originalIndex, field.name, e.target.value === '' ? '' : Number(e.target.value))
                    }
                    className="admin-input"
                    placeholder={field.placeholder}
                    min={field.min}
                    max={field.max}
                  />
                ) : (
                  <input
                    type="text"
                    value={getByPath(item, field.name) || ''}
                    onChange={(e) => updateItem(originalIndex, field.name, e.target.value)}
                    className="admin-input"
                    placeholder={field.placeholder}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
      
      <button
        type="button"
        onClick={addItem}
        className="admin-btn admin-btn-secondary admin-btn-sm"
      >
        <Plus className="h-4 w-4" />
        {addButtonText || `Add ${label.slice(0, -1)}`}
      </button>
    </div>
  );
}

export function CollapsibleSection({ 
  title, 
  icon: Icon, 
  isExpanded, 
  onToggle, 
  children,
  badge 
}) {
  return (
    <div className="admin-surface mb-4 overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors hover:bg-[color:var(--admin-bg-muted)]"
      >
        <div className="flex min-w-0 items-center gap-3">
          {Icon && <Icon className="h-5 w-5 shrink-0 text-[color:var(--admin-accent)]" />}
          <h2 className="font-semibold tracking-tight" style={{ fontSize: 'var(--admin-text-lg)' }}>
            {title}
          </h2>
          {badge && (
            <span className="rounded-full bg-[color:var(--admin-accent-subtle)] px-2 py-0.5 font-medium text-[color:var(--admin-accent)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
              {badge}
            </span>
          )}
        </div>
        {isExpanded ? (
          <ChevronUp className="h-5 w-5 text-[color:var(--admin-fg-muted)]" />
        ) : (
          <ChevronDown className="h-5 w-5 text-[color:var(--admin-fg-muted)]" />
        )}
      </button>
      
      {isExpanded && (
        <div className="border-t border-[color:var(--admin-border)] px-5 py-5">
          {children}
        </div>
      )}
    </div>
  );
}

export function TabsContainer({ tabs, activeTab, onTabChange, children }) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8 px-6">
          {tabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
              {tab.badge && (
                <span className="ml-2 px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>
      
      <div className="p-6">
        {children}
      </div>
    </div>
  );
}

export function SmartFormProvider({ children, formData, updateFormData }) {
  const handleNestedChange = (path, value) => {
    updateFormData(setNestedValue(formData, path, value));
  };

  const handleArrayUpdate = (path, newArray) => {
    updateFormData(setNestedValue(formData, path, newArray));
  };

  return (
    <div className="smart-form-provider">
      {children}
    </div>
  );
}
