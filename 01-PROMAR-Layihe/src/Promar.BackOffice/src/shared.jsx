import { useEffect, useRef, useState } from "react";
import { request } from "./api";

export const localText = value => String(value ?? "").toLocaleLowerCase("az-AZ");
export const formatSerial = number => String(number ?? 0).padStart(5, "0");
export const formatSerial6 = number => String(number ?? 0).padStart(6, "0");

export const ACCESS_MODES = {
  pos: "POS",
  backoffice: "Back-office",
  both: "POS + Back-office"
};

export const PERMISSION_SECTIONS = [
  {
    id: "pos",
    label: "Ofisiant POS",
    groups: [
      {
        id: "pos-daily",
        label: "Gündəlik iş",
        items: [
          ["pos.hall", "Zallar"],
          ["pos.order", "Sifariş ekranı"],
          ["pos.users", "İstifadəçilər"],
          ["pos.hall-editor", "Masa redaktəsi"],
          ["pos.current-sales", "Cari satışlar"]
        ]
      },
      {
        id: "pos-reports",
        label: "Hesabat və tarixçə",
        items: [
          ["pos.x-report", "X hesabat"],
          ["pos.z-report", "Z hesabat"],
          ["pos.closed-orders", "Bağlı sifarişlər"],
          ["pos.cancel-history", "Ləğv tarixçəsi"],
          ["pos.monthly-sales", "Aylıq satışlar"]
        ]
      },
      {
        id: "pos-cancel",
        label: "Ləğv səlahiyyətləri",
        items: [
          ["pos.cancel_sent_item", "Göndərilmiş məhsulu ləğv et"],
          ["pos.approve_cancel", "Menecer ləğv təsdiqi"]
        ]
      }
    ]
  },
  {
    id: "backoffice",
    label: "Back-office",
    groups: [
      {
        id: "bo-products",
        label: "Menyu və məhsullar",
        items: [
          ["bo.products", "Bütün məhsullar"],
          ["bo.ready", "Hazır məhsul"],
          ["bo.production", "İstehsal"],
          ["bo.raw", "Xammal"]
        ]
      },
      {
        id: "bo-personal",
        label: "Personal",
        items: [
          ["bo.employees", "İşçilər"],
          ["bo.users", "İstifadəçilər"],
          ["bo.roles", "Rollar"]
        ]
      },
      {
        id: "bo-service",
        label: "Servis",
        items: [
          ["bo.equipment", "Avadanlıqlar"],
          ["bo.database", "Database"]
        ]
      },
      {
        id: "bo-reports",
        label: "Hesabat",
        items: [
          ["bo.report-purchases", "Alış"],
          ["bo.report-sales", "Satış"],
          ["bo.report-production", "İstehsal"],
          ["bo.report-stock", "Qalıq"]
        ]
      }
    ]
  }
];

export const POS_PERMISSION_KEYS = PERMISSION_SECTIONS[0].groups.flatMap(g => g.items.map(([key]) => key));
export const BO_PERMISSION_KEYS = PERMISSION_SECTIONS[1].groups.flatMap(g => g.items.map(([key]) => key));
export const ALL_PERMISSION_KEYS = [...POS_PERMISSION_KEYS, ...BO_PERMISSION_KEYS];

export function hasPermission(user, key) {
  return Array.isArray(user?.permissions) && user.permissions.includes(key);
}

export function hasAnyPermission(user, keys) {
  return Array.isArray(user?.permissions) && keys.some(key => user.permissions.includes(key));
}

const iconPaths = {
  plus: <path d="M12 5v14M5 12h14" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 5 5" />
    </>
  ),
  chevron: <path d="m9 6 6 6-6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  folder: (
    <>
      <path d="M3 6.5h7l2 2h9v11H3V6.5Z" />
      <path d="M3 6.5V4h6l2 2.5" />
    </>
  ),
  folderOpen: <path d="M3 18V6h7l2 2h9v3M3 18l3-7h17l-3 7H3Z" />,
  folderPlus: <path d="M3 6h7l2 2h9v12H3V6Zm9 5v6m-3-3h6" />,
  item: <path d="M7 3h9l3 3v15H7zM16 3v4h3M10 11h6m-6 4h6" />,
  filter: <path d="M3 4h18l-7 8v6l-4 2v-8L3 4Z" />,
  check: <path d="m5 12 4 4L19 6" />,
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9" r="1.5" />
      <path d="m3 17 5-5 4 4 3-3 6 6" />
    </>
  ),
  edit: <path d="M12 20H4v-8M15 4l5 5M5 19l2-6L17 3l4 4-10 10-6 2Z" />,
  more: (
    <>
      <circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none" />
    </>
  ),
  qr: (
    <>
      <rect x="3" y="3" width="5" height="5" rx=".8" />
      <rect x="16" y="3" width="5" height="5" rx=".8" />
      <rect x="3" y="16" width="5" height="5" rx=".8" />
      <path d="M12 3v4m-9 5h5m4 0h4v3m-4 6v-5h3m6-5v3h-3m0 4h3v3h-3" />
    </>
  ),
  receipt: <path d="m5 3 3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2zM8 9h8m-8 4h8m-8 4h5" />,
  refresh: <path d="M20 10a8 8 0 0 0-14-5L3 8m0-5v5h5m-4 6a8 8 0 0 0 14 5l3-3m0 5v-5h-5" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  team: (
    <>
      <circle cx="9" cy="7" r="3" />
      <path d="M3 20v-2a6 6 0 0 1 12 0v2M16 4.5a3 3 0 0 1 0 6M21 20v-2a5.5 5.5 0 0 0-4-5.3" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="7" r="3.4" />
      <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
    </>
  ),
  shield: <path d="M12 3 4 6.5v5.5c0 4.8 3.4 8.2 8 9.5 4.6-1.3 8-4.7 8-9.5V6.5L12 3Zm-3 9 2 2 4-4" />,
  logout: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9" />,
  lock: (
    <>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  cancel: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15 9-6 6m0-6 6 6" />
    </>
  ),
  trash: <path d="M3 6h18M8 6V3h8v3m3 0-1 15H6L5 6m5 4v7m4-7v7" />
};

export function Icon({ name, className = "" }) {
  return (
    <svg
      className={className ? `icon ${className}` : "icon"}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconPaths[name]}
    </svg>
  );
}

export function Dialog({ title, children, close, busy = false, className = "" }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => {
      if (element.open) element.close();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className={className || undefined}
      aria-label={title}
      onCancel={event => {
        event.preventDefault();
        if (!busy) close();
      }}
    >
      <header className="dialog-head">
        <h2>{title}</h2>
        <button className="icon-btn dialog-close" type="button" aria-label="Bağla" onClick={close} disabled={busy}>
          <Icon name="close" />
        </button>
      </header>
      {children}
    </dialog>
  );
}

export function Search({ value, onChange, label }) {
  return (
    <label className="search">
      <Icon name="search" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={event => onChange(event.target.value)}
      />
      {value ? (
        <button
          type="button"
          className="search-clear"
          aria-label="Axtarışı təmizlə"
          onClick={() => onChange("")}
        >
          <Icon name="close" />
        </button>
      ) : null}
    </label>
  );
}

export function Notice({ error, loading, notice }) {
  if (error) return <div className="notice error" role="alert">{error}</div>;
  if (loading || notice) return <div className="notice" role="status">{loading ? "Yüklənir…" : notice}</div>;
  return null;
}

export function ForbiddenView({ title = "Giriş icazəsi yoxdur", message, roleName, fallbackRoute, fallbackLabel }) {
  return (
    <section className="workspace" aria-label={title}>
      <div className="forbidden-state" role="alert">
        <div className="forbidden-icon">
          <Icon name="lock" />
        </div>
        <h2>{title}</h2>
        <p>{message || "Cari rolunuz bu bölməyə baxmaq və ya əməliyyat aparmaq üçün icazə vermir."}</p>
        {roleName ? <p className="forbidden-meta">Aktiv rol: <strong>{roleName}</strong></p> : null}
        {fallbackRoute && fallbackLabel ? (
          <a className="btn-link primary" href={`#${fallbackRoute}`}>
            {fallbackLabel} bölməsinə keç
          </a>
        ) : null}
      </div>
    </section>
  );
}

export function useList(path, enabled = true) {
  const [items, setItems] = useState([]);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState("");
  const [errorStatus, setErrorStatus] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      setError("");
      setErrorStatus(0);
      return;
    }
    const abort = new AbortController();
    setLoading(true);
    setError("");
    setErrorStatus(0);
    request(path, { signal: abort.signal, expectArray: true })
      .then(
        data => {
          setItems(data ?? []);
        },
        err => {
          if (err.name !== "AbortError") {
            setError(err.message);
            setErrorStatus(err.status ?? 0);
          }
        }
      )
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [path, enabled, version]);

  return {
    items,
    loading,
    error,
    errorStatus,
    reload: () => setVersion(value => value + 1)
  };
}

export function activateTableRow(event, action) {
  if (event.target !== event.currentTarget) return;
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    action();
  }
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    const rows = [...event.currentTarget.parentElement.querySelectorAll("[data-key]")];
    const row = rows[rows.indexOf(event.currentTarget) + (event.key === "ArrowDown" ? 1 : -1)];
    if (row) {
      event.preventDefault();
      row.focus();
    }
  }
}
