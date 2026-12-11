import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, localText } from "./shared";

function safeShowPopover(node) {
  if (!node || typeof node.showPopover !== "function") return;
  try {
    if (!node.matches(":popover-open")) node.showPopover();
  } catch {
    // Popover API fallback handled by fixed positioning.
  }
}

function safeHidePopover(node) {
  if (!node || typeof node.hidePopover !== "function") return;
  try {
    if (node.matches(":popover-open")) node.hidePopover();
  } catch {
    // Ignore if already hidden or detached.
  }
}

export function RowActionMenu({ anchorEl, label, items, error = "", onClose }) {
  const menuRef = useRef(null);
  const [style, setStyle] = useState({ left: -9999, top: -9999 });

  const updatePosition = useCallback(() => {
    const node = menuRef.current;
    if (!node || !anchorEl || !anchorEl.isConnected) return;
    const triggerRect = anchorEl.getBoundingClientRect();
    const menuRect = node.getBoundingClientRect();
    const margin = 8;
    const below = window.innerHeight - triggerRect.bottom - margin;
    const above = triggerRect.top - margin;
    const openUp = menuRect.height > below && above > below;
    const left = Math.max(
      margin,
      Math.min(triggerRect.right - menuRect.width, window.innerWidth - menuRect.width - margin)
    );
    const top = Math.max(
      margin,
      Math.min(
        openUp ? triggerRect.top - menuRect.height - 2 : triggerRect.bottom + 2,
        window.innerHeight - menuRect.height - margin
      )
    );
    setStyle({ left: Math.round(left), top: Math.round(top) });
  }, [anchorEl]);

  useLayoutEffect(() => {
    const node = menuRef.current;
    if (!node) return;
    safeShowPopover(node);
    updatePosition();
    const firstEnabled = node.querySelector('button[role="menuitem"]:not(:disabled)');
    firstEnabled?.focus({ preventScroll: true });
    return () => safeHidePopover(node);
  }, [updatePosition]);

  useEffect(() => {
    updatePosition();
  }, [error, items, updatePosition]);

  useEffect(() => {
    function handlePointerDown(event) {
      const node = menuRef.current;
      if (!node) return;
      if (!node.contains(event.target) && !anchorEl?.contains(event.target)) {
        onClose(false);
      }
    }

    function handleKeyDown(event) {
      const node = menuRef.current;
      if (!node) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose(true);
        return;
      }
      if (event.key === "Tab") {
        onClose(true);
        return;
      }
      if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        const enabled = [...node.querySelectorAll('button[role="menuitem"]:not(:disabled)')];
        if (!enabled.length) return;
        const currentIndex = enabled.indexOf(document.activeElement);
        let nextIndex = 0;
        if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = enabled.length - 1;
        else if (event.key === "ArrowDown") nextIndex = (currentIndex + 1 + enabled.length) % enabled.length;
        else nextIndex = (currentIndex - 1 + enabled.length) % enabled.length;
        enabled[nextIndex]?.focus({ preventScroll: true });
      }
    }

    function handleScroll(event) {
      const node = menuRef.current;
      if (!node || node.contains(event.target)) return;
      if (!anchorEl?.isConnected) {
        onClose(false);
        return;
      }
      const triggerRect = anchorEl.getBoundingClientRect();
      const scroller = anchorEl.closest(".table-scroll, .products-table-scroll")?.getBoundingClientRect();
      if (scroller && (triggerRect.bottom <= scroller.top + 32 || triggerRect.top >= scroller.bottom)) {
        onClose(false);
      } else {
        updatePosition();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("resize", updatePosition);
    document.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("resize", updatePosition);
      document.removeEventListener("scroll", handleScroll, true);
    };
  }, [anchorEl, onClose, updatePosition]);

  const portalHost = anchorEl?.closest("dialog") || document.body;

  return createPortal(
    <div
      ref={menuRef}
      className="row-action-menu"
      popover="manual"
      role="menu"
      aria-label={label}
      style={{ left: `${style.left}px`, top: `${style.top}px` }}
      onClick={event => event.stopPropagation()}
    >
      {items.map(item =>
        item.divider ? (
          <div key={item.id} className="row-menu-divider" role="separator" />
        ) : (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            className={item.danger ? "row-menu-item danger" : "row-menu-item"}
            disabled={item.disabled}
            title={item.title || undefined}
            data-row-action={item.id}
            onClick={() => {
              if (!item.disabled) item.onSelect?.();
            }}
          >
            <Icon name={item.icon} className={item.iconClassName || "tree-icon"} />
            <span>{item.label}</span>
            {item.hint ? <small>{item.hint}</small> : null}
          </button>
        )
      )}
      {error ? (
        <p className="row-menu-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>,
    portalHost
  );
}

const INLINE_PRINTER_OPTIONS = [
  { value: "", label: "Təyin edilməyib" },
  { value: "kitchen", label: "Mətbəx" },
  { value: "bar", label: "Bar" }
];

export function DesktopPicker({
  id,
  value,
  options,
  onChange,
  title,
  placeholder = "Seçin",
  displayLabel,
  triggerClassName = "group-trigger",
  triggerContent = null,
  triggerTitle,
  ariaPressed,
  ariaLabel,
  ariaLabelledBy,
  ariaInvalid = false,
  disabled = false,
  searchable = false,
  allowFull = false,
  minWidth = 220,
  createLabel = "Yeni qrup",
  showPrinterOnCreate = false,
  onInlineCreate = null,
  triggerRef: externalTriggerRef = null
}) {
  const internalTriggerRef = useRef(null);
  const triggerRef = externalTriggerRef || internalTriggerRef;
  const surfaceRef = useRef(null);
  const listRef = useRef(null);
  const searchRef = useRef(null);
  const createInputRef = useRef(null);
  const baseId = useId();
  const listId = `${baseId}-list`;

  const [mode, setMode] = useState(null); // null | "quick" | "full"
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [pos, setPos] = useState({ left: -9999, top: -9999, width: minWidth, maxHeight: 320 });

  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPrinter, setNewPrinter] = useState("");
  const [createError, setCreateError] = useState("");
  const [createBusy, setCreateBusy] = useState(false);

  const isLong = searchable || options.length > 8;
  const showSearch = isLong || mode === "full";
  const canCreate = Boolean(onInlineCreate) && !disabled;

  const visible = useMemo(() => {
    const q = localText(query.trim());
    if (!q) return options;
    return options.filter(option => localText(option.label).includes(q));
  }, [options, query]);

  const currentOption = useMemo(
    () => options.find(option => option.value === value) ?? null,
    [options, value]
  );

  const closePicker = useCallback(
    (restoreFocus = true) => {
      setMode(null);
      setQuery("");
      setCreating(false);
      setNewName("");
      setNewPrinter("");
      setCreateError("");
      setCreateBusy(false);
      if (restoreFocus && triggerRef.current?.isConnected) {
        requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
      }
    },
    [triggerRef]
  );

  const openPicker = useCallback(
    (targetMode = "quick") => {
      if (disabled) return;
      const nextMode = targetMode === "full" && (allowFull || isLong) ? "full" : "quick";
      setQuery("");
      setCreating(false);
      setCreateError("");
      const chosenIdx = options.findIndex(option => option.value === value);
      setActiveIndex(chosenIdx >= 0 ? chosenIdx : 0);
      setMode(nextMode);
    },
    [allowFull, disabled, isLong, options, value]
  );

  const selectValue = useCallback(
    nextVal => {
      onChange(nextVal);
      closePicker(true);
    },
    [closePicker, onChange]
  );

  const startInlineCreate = useCallback(() => {
    if (!canCreate) return;
    setCreating(true);
    setNewName(query.trim());
    setNewPrinter("");
    setCreateError("");
    requestAnimationFrame(() => createInputRef.current?.focus({ preventScroll: true }));
  }, [canCreate, query]);

  const cancelInlineCreate = useCallback(() => {
    setCreating(false);
    setCreateError("");
    requestAnimationFrame(() => {
      (searchRef.current || listRef.current)?.focus({ preventScroll: true });
    });
  }, []);

  const submitInlineCreate = useCallback(async () => {
    if (!onInlineCreate || createBusy) return;
    const clean = newName.trim().replace(/\s+/g, " ");
    if (!clean) {
      setCreateError("Qrup adını daxil edin.");
      createInputRef.current?.focus({ preventScroll: true });
      return;
    }
    if (clean.length > 100) {
      setCreateError("Qrup adı maksimum 100 simvol ola bilər.");
      createInputRef.current?.focus({ preventScroll: true });
      return;
    }
    setCreateBusy(true);
    setCreateError("");
    try {
      const createdValue = await onInlineCreate({ name: clean, printer: newPrinter });
      if (createdValue !== undefined && createdValue !== null) {
        onChange(createdValue);
      }
      closePicker(true);
    } catch (err) {
      setCreateError(err?.message || "Qrup yaradılmadı.");
      setCreateBusy(false);
      createInputRef.current?.focus({ preventScroll: true });
    }
  }, [closePicker, createBusy, newName, newPrinter, onChange, onInlineCreate]);

  // Clamp activeIndex when filtered list shrinks
  useEffect(() => {
    if (!mode) return;
    setActiveIndex(prev => {
      if (!visible.length) return 0;
      if (prev >= 0 && prev < visible.length) return prev;
      const chosenIdx = visible.findIndex(option => option.value === value);
      return chosenIdx >= 0 ? chosenIdx : 0;
    });
  }, [mode, visible, value]);

  // Scroll highlighted option into view
  useEffect(() => {
    if (!mode || creating) return;
    const row = listRef.current?.querySelector(`[data-picker-index="${activeIndex}"]`);
    row?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, creating, mode]);

  const positionPopover = useCallback(() => {
    if (mode !== "quick") return;
    const node = surfaceRef.current;
    const trigger = triggerRef.current;
    if (!node || !trigger || !trigger.isConnected) return;
    const r = trigger.getBoundingClientRect();
    const margin = 8;
    const width = Math.min(window.innerWidth - margin * 2, Math.max(r.width, minWidth));
    node.style.width = `${width}px`;
    node.style.maxHeight = "none";
    const h = node.getBoundingClientRect().height;
    const below = window.innerHeight - r.bottom - margin - 2;
    const above = r.top - margin - 2;
    const openUp = h > below && above > below;
    const avail = Math.max(104, openUp ? above : below);
    const maxHeight = Math.min(h, avail);
    node.style.maxHeight = `${maxHeight}px`;
    const actual = node.getBoundingClientRect().height;
    const left = Math.max(margin, Math.min(r.left, window.innerWidth - margin - width));
    const top = Math.max(
      margin,
      Math.min(openUp ? r.top - actual - 2 : r.bottom + 2, window.innerHeight - margin - actual)
    );
    setPos({ left: Math.round(left), top: Math.round(top), width: Math.round(width), maxHeight: Math.round(maxHeight) });
  }, [minWidth, mode, triggerRef]);

  useLayoutEffect(() => {
    const node = surfaceRef.current;
    if (!mode || !node) return;
    if (mode === "quick") {
      safeShowPopover(node);
      positionPopover();
      const target = creating ? createInputRef.current : searchRef.current || listRef.current;
      target?.focus({ preventScroll: true });
      return () => safeHidePopover(node);
    }
    if (mode === "full") {
      if (!node.open) node.showModal();
      const target = creating ? createInputRef.current : searchRef.current || listRef.current;
      target?.focus({ preventScroll: true });
      return () => {
        if (node.open) node.close();
      };
    }
    return undefined;
  }, [mode, positionPopover]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (mode === "quick") positionPopover();
  }, [mode, visible.length, creating, createError, positionPopover]);

  useEffect(() => {
    if (!mode) return undefined;

    function handlePointerDown(event) {
      if (mode !== "quick") return;
      const node = surfaceRef.current;
      if (node && !node.contains(event.target) && !triggerRef.current?.contains(event.target)) {
        closePicker(false);
      }
    }

    function handleKeyDown(event) {
      const node = surfaceRef.current;
      if (!node) return;

      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (creating && !createBusy) {
          cancelInlineCreate();
        } else if (!createBusy) {
          closePicker(true);
        }
        return;
      }

      if (creating) return;

      if (event.key === "F4" && (allowFull || isLong)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (mode === "quick") setMode("full");
        return;
      }

      if (event.key === "Insert" && canCreate) {
        event.preventDefault();
        event.stopImmediatePropagation();
        startInlineCreate();
        return;
      }

      if (!node.contains(event.target)) return;
      const isActionBtn = Boolean(event.target.closest("[data-picker-action]"));

      if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!visible.length) return;
        setActiveIndex(prev => {
          if (event.key === "Home") return 0;
          if (event.key === "End") return visible.length - 1;
          return Math.max(0, Math.min(visible.length - 1, prev + (event.key === "ArrowDown" ? 1 : -1)));
        });
        return;
      }

      if (event.key === "Enter" && !isActionBtn && !event.isComposing) {
        event.preventDefault();
        event.stopImmediatePropagation();
        const chosen = visible[activeIndex];
        if (chosen) selectValue(chosen.value);
        return;
      }

      if (event.key === "Tab" && mode === "quick") {
        const actions = [...node.querySelectorAll("[data-picker-action]")];
        const idx = actions.indexOf(event.target);
        if (!event.shiftKey && idx < actions.length - 1) {
          event.preventDefault();
          actions[idx + 1]?.focus();
          return;
        }
        if (event.shiftKey && idx >= 0) {
          event.preventDefault();
          (idx > 0 ? actions[idx - 1] : searchRef.current || listRef.current)?.focus();
          return;
        }
        closePicker(true);
        return;
      }

      if (!showSearch && !isActionBtn && event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
        const keyChar = localText(event.key);
        const matchIdx = visible.findIndex(option => localText(option.label).startsWith(keyChar));
        if (matchIdx >= 0) {
          event.preventDefault();
          setActiveIndex(matchIdx);
        }
      }
    }

    function handleScroll(event) {
      if (mode !== "quick") return;
      const node = surfaceRef.current;
      if (node && !node.contains(event.target)) positionPopover();
    }

    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("resize", positionPopover);
    document.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("resize", positionPopover);
      document.removeEventListener("scroll", handleScroll, true);
    };
  }, [
    activeIndex,
    allowFull,
    canCreate,
    cancelInlineCreate,
    closePicker,
    createBusy,
    creating,
    isLong,
    mode,
    positionPopover,
    selectValue,
    showSearch,
    startInlineCreate,
    triggerRef,
    visible
  ]);

  function handleTriggerKeyDown(event) {
    if (disabled || mode) return;
    if (["ArrowDown", "ArrowUp", "F4"].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      openPicker(event.key === "F4" ? "full" : "quick");
    }
  }

  const labelText = displayLabel ?? currentOption?.label ?? placeholder;
  const parentDialog = triggerRef.current?.closest("dialog");
  const portalHost = mode === "full" ? document.body : parentDialog || document.body;

  const pickerBody = (
    <>
      {mode === "full" ? (
        <header className="desktop-picker-head">
          <h2>{title}</h2>
          <button
            type="button"
            className="picker-close"
            data-picker-action="cancel"
            aria-label="Bağla"
            onClick={() => closePicker(true)}
          >
            <Icon name="close" className="tree-icon" />
          </button>
        </header>
      ) : null}

      {showSearch && !creating ? (
        <div className="desktop-picker-search">
          <Icon name="search" className="tree-icon" />
          <input
            ref={searchRef}
            type="text"
            data-picker-search=""
            aria-label="Siyahıda axtar"
            placeholder="Axtar"
            autoComplete="off"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={visible.length ? `${baseId}-opt-${activeIndex}` : undefined}
            value={query}
            onChange={event => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
          />
        </div>
      ) : null}

      {creating ? (
        <div className="picker-inline-create" onClick={event => event.stopPropagation()}>
          <label className="picker-create-field">
            <span>
              {createLabel} <em className="req">*</em>
            </span>
            <input
              ref={createInputRef}
              type="text"
              maxLength={100}
              placeholder="Qrupun adını daxil edin"
              autoComplete="off"
              disabled={createBusy}
              value={newName}
              onChange={event => {
                setNewName(event.target.value);
                if (createError) setCreateError("");
              }}
              onKeyDown={event => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  event.stopPropagation();
                  submitInlineCreate();
                }
              }}
            />
          </label>

          {showPrinterOnCreate ? (
            <div className="picker-create-field">
              <span>Sifariş çap printeri</span>
              <div className="picker-printer-pills" role="group" aria-label="Qrup printeri">
                {INLINE_PRINTER_OPTIONS.map(opt => (
                  <button
                    key={opt.value || "none"}
                    type="button"
                    className={newPrinter === opt.value ? "picker-pill active" : "picker-pill"}
                    aria-pressed={newPrinter === opt.value}
                    disabled={createBusy}
                    onClick={() => setNewPrinter(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {createError ? (
            <p className="picker-create-error" role="alert">
              {createError}
            </p>
          ) : null}

          <div className="picker-create-actions">
            <button
              type="button"
              className="catalog-btn secondary"
              disabled={createBusy}
              onClick={cancelInlineCreate}
            >
              İmtina
            </button>
            <button
              type="button"
              className="catalog-btn primary"
              disabled={createBusy}
              onClick={submitInlineCreate}
            >
              {createBusy ? "Yaradılır…" : "Əlavə et"}
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={listRef}
          id={listId}
          className="desktop-picker-list"
          role="listbox"
          aria-label={title}
          tabIndex={showSearch ? -1 : 0}
          aria-activedescendant={visible.length ? `${baseId}-opt-${activeIndex}` : undefined}
        >
          {visible.length ? (
            visible.map((option, idx) => {
              const isChosen = option.value === value;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={option.value === "" ? "__empty__" : option.value}
                  id={`${baseId}-opt-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={isChosen}
                  tabIndex={-1}
                  data-picker-index={idx}
                  className={`desktop-picker-option${isChosen ? " chosen" : ""}${isActive ? " active-option" : ""}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    setActiveIndex(idx);
                    if (mode === "quick") selectValue(option.value);
                  }}
                  onDoubleClick={() => {
                    if (mode === "full") selectValue(option.value);
                  }}
                >
                  {option.icon ? <Icon name={option.icon} className="tree-icon" /> : null}
                  <span>{option.label}</span>
                  {isChosen ? <Icon name="check" className="tree-icon picker-check" /> : null}
                </button>
              );
            })
          ) : (
            <p className="picker-empty">Uyğun nəticə yoxdur.</p>
          )}
        </div>
      )}

      {!creating && mode === "full" ? (
        <footer className="desktop-picker-actions full-actions">
          {canCreate ? (
            <button
              type="button"
              className="picker-create-labeled"
              data-picker-action="create"
              onClick={startInlineCreate}
            >
              <Icon name="plus" className="tree-icon" />
              <span>{createLabel}</span>
            </button>
          ) : null}
          <button
            type="button"
            className="catalog-btn secondary"
            data-picker-action="cancel"
            onClick={() => closePicker(true)}
          >
            İmtina
          </button>
          <button
            type="button"
            className="catalog-btn primary"
            data-picker-action="confirm"
            disabled={!visible.length}
            onClick={() => {
              const chosen = visible[activeIndex];
              if (chosen) selectValue(chosen.value);
            }}
          >
            Seç
          </button>
        </footer>
      ) : null}

      {!creating && mode === "quick" && ((allowFull && isLong) || canCreate) ? (
        <footer className="desktop-picker-actions">
          {allowFull && isLong ? (
            <button
              type="button"
              className="picker-all"
              data-picker-action="full"
              onClick={() => setMode("full")}
            >
              Hamısını göstər <kbd>F4</kbd>
            </button>
          ) : (
            <span />
          )}
          {canCreate ? (
            <button
              type="button"
              className="picker-create-labeled"
              data-picker-action="create"
              title={createLabel}
              onClick={startInlineCreate}
            >
              <Icon name="plus" className="tree-icon" />
              <span>{createLabel}</span>
            </button>
          ) : null}
        </footer>
      ) : null}
    </>
  );

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={triggerClassName}
        disabled={disabled}
        title={triggerTitle || undefined}
        aria-haspopup="listbox"
        aria-expanded={Boolean(mode)}
        aria-controls={mode ? listId : undefined}
        aria-pressed={ariaPressed}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-invalid={ariaInvalid ? "true" : undefined}
        onKeyDown={handleTriggerKeyDown}
        onClick={() => {
          if (mode) closePicker(true);
          else openPicker("quick");
        }}
      >
        {triggerContent ?? (
          <>
            <span id={id ? `${id}-value` : undefined}>{labelText}</span>
            <Icon name="down" className="tree-icon" />
          </>
        )}
      </button>

      {mode === "quick"
        ? createPortal(
            <div
              ref={surfaceRef}
              className="desktop-picker-popover"
              popover="manual"
              style={{
                left: `${pos.left}px`,
                top: `${pos.top}px`,
                width: `${pos.width}px`,
                maxHeight: `${pos.maxHeight}px`
              }}
              onClick={event => event.stopPropagation()}
            >
              {pickerBody}
            </div>,
            portalHost
          )
        : null}

      {mode === "full"
        ? createPortal(
            <dialog
              ref={surfaceRef}
              className="desktop-picker-dialog"
              aria-label={title}
              onCancel={event => {
                event.preventDefault();
                if (!createBusy) closePicker(true);
              }}
              onClick={event => event.stopPropagation()}
            >
              {pickerBody}
            </dialog>,
            portalHost
          )
        : null}
    </>
  );
}
