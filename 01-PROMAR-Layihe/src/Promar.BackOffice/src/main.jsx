import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { clearAuthToken, request, setUnauthorizedHandler } from "./api";
import { AuthBootView, LoginView, SetupView } from "./auth";
import { EmployeesView, RolesView, UsersView } from "./personal";
import {
  Dialog,
  ForbiddenView,
  Icon,
  Notice,
  Search,
  activateTableRow,
  hasAnyPermission,
  hasPermission,
  localText,
  useList
} from "./shared";
import "./style.css";

const money = new Intl.NumberFormat("az-Latn-AZ", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});
const dateTime = new Intl.DateTimeFormat("az-AZ", {
  dateStyle: "short",
  timeStyle: "short"
});
const amountText = amount => money.formatToParts(amount).map(part => {
  if (part.type === "decimal") return ",";
  if (part.type === "group") return "\u00a0";
  return part.value;
}).join("");
const moneyText = amount => `${amountText(amount)} AZN`;
const paymentText = method => ({ cash: "Nağd", card: "Kart" })[method] ?? method;
const saleNumber = sale => sale.id;

const PRODUCT_VIEW_PERMS = ["bo.products", "bo.ready", "bo.production", "bo.raw"];
const PERSONAL_ROUTES = ["employees", "users", "roles"];

const ROUTES = {
  products: {
    label: "Məhsullar",
    group: null,
    canView: user => hasAnyPermission(user, PRODUCT_VIEW_PERMS)
  },
  sales: {
    label: "Satışlar",
    group: null,
    canView: user => hasPermission(user, "bo.report-sales")
  },
  cancellations: {
    label: "Ləğv tarixçəsi",
    group: null,
    canView: user => hasAnyPermission(user, ["bo.report-sales", "pos.cancel-history"])
  },
  employees: {
    label: "İşçilər",
    group: "Personal",
    canView: user => hasPermission(user, "bo.employees")
  },
  users: {
    label: "İstifadəçilər",
    group: "Personal",
    canView: user => hasPermission(user, "bo.users")
  },
  roles: {
    label: "Rollar",
    group: "Personal",
    canView: user => hasPermission(user, "bo.roles")
  }
};

const ROUTE_ORDER = ["products", "sales", "cancellations", "employees", "users", "roles"];

function parseHashRoute(hash) {
  const clean = String(hash ?? "").replace(/^#/, "").trim();
  if (clean === "personal") return "employees";
  return Object.hasOwn(ROUTES, clean) ? clean : null;
}

function firstAllowedRoute(user) {
  return ROUTE_ORDER.find(route => ROUTES[route].canView(user)) ?? null;
}

function ProductForm({ product, categories, close, saved }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const category = String(form.get("category") ?? "").trim();
    const value = String(form.get("price") ?? "").trim().replace(",", ".");
    const price = Number(value);
    if (!name || !category || !/^\d+(?:\.\d{1,2})?$/.test(value) || !Number.isFinite(price) || price > 999_999_999.99) {
      setError("Adı, qrupu və iki onluq rəqəmə qədər satış qiymətini daxil edin.");
      return;
    }
    const data = { name, category, price, sendToKitchen: form.has("sendToKitchen"), active: form.has("active") };
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await request(
        product ? `/api/products/${encodeURIComponent(product.id)}` : "/api/products",
        { method: product ? "PUT" : "POST", data }
      );
      saved(data);
    } catch (err) {
      setError(err.message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <Dialog title={product ? "Məhsul kartı" : "Yeni məhsul"} close={close} busy={busy}>
      <form onSubmit={submit}>
        <fieldset disabled={busy} className="form-fields">
          <label className="wide">
            <span>Məhsul adı <em className="req">*</em></span>
            <input name="name" defaultValue={product?.name} required maxLength={140} autoFocus />
          </label>
          <label>
            <span>Qrup <em className="req">*</em></span>
            <input name="category" list="catalog-groups" defaultValue={product?.category} required maxLength={100} />
          </label>
          <datalist id="catalog-groups">
            {categories.map(category => <option value={category} key={category} />)}
          </datalist>
          <label>
            <span>Satış qiyməti · AZN <em className="req">*</em></span>
            <input name="price" inputMode="decimal" defaultValue={product ? String(product.price).replace(".", ",") : ""} required />
          </label>
          <label className="checkbox">
            <input type="checkbox" name="sendToKitchen" defaultChecked={product?.sendToKitchen} /> Mətbəxə göndər
          </label>
          <label className="checkbox">
            <input type="checkbox" name="active" defaultChecked={product?.active ?? true} /> Aktiv
          </label>
        </fieldset>
        <Notice error={error} />
        <footer className="dialog-footer">
          <button type="button" onClick={close} disabled={busy}>İmtina</button>
          <button className="primary" type="submit" disabled={busy}>{busy ? "Saxlanılır…" : "Yadda saxla"}</button>
        </footer>
      </form>
    </Dialog>
  );
}

function Catalog({ currentUser, fallbackNav }) {
  const canView = ROUTES.products.canView(currentUser);
  const canEdit = hasPermission(currentUser, "bo.products");
  const { items, loading, error, errorStatus, reload } = useList("/api/catalog", canView);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [folds, setFolds] = useState(new Set());
  const [selected, setSelected] = useState("");
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState("");

  if (!canView || errorStatus === 403) {
    return (
      <ForbiddenView
        message={errorStatus === 403 ? error : "Məhsul kataloquna baxmaq üçün «Menyu və məhsullar» icazəsi tələb olunur."}
        roleName={currentUser?.roleName}
        fallbackRoute={fallbackNav?.route}
        fallbackLabel={fallbackNav?.label}
      />
    );
  }

  const categories = [...new Set(items.map(product => product.category))];
  const search = localText(query.trim());
  const visibleGroups = categories
    .filter(category => filter === "" || category === filter)
    .map(category => ({
      category,
      products: items.filter(
        product =>
          product.category === category &&
          (!search || localText(category).includes(search) || localText(product.name).includes(search))
      )
    }))
    .filter(group => group.products.length);
  const visibleCount = visibleGroups.reduce((count, group) => count + group.products.length, 0);
  const activeProduct = items.find(product => `p:${product.id}` === selected);
  const activeGroup = selected.startsWith("c:") ? selected.slice(2) : "";

  function toggle(category) {
    setFolds(previous => {
      const next = new Set(previous);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  }

  return (
    <section className="workspace" aria-label="Məhsullar">
      <div className="toolbar">
        {canEdit ? (
          <button className="primary" type="button" onClick={() => setForm({})}>
            <Icon name="plus" /> Yeni məhsul
          </button>
        ) : null}
        <Search value={query} onChange={setQuery} label="Məhsul və ya qrup axtar" />
        <label className="control-select">
          <span>Qrup</span>
          <select aria-label="Qrupu süzgəcdən keçir" value={filter} onChange={event => setFilter(event.target.value)}>
            <option value="">Bütün qruplar</option>
            {categories.map(category => <option key={category}>{category}</option>)}
          </select>
        </label>
        <button className="icon-btn" type="button" onClick={reload} disabled={loading} title="Kataloqu yenilə" aria-label="Kataloqu yenilə">
          <Icon name="refresh" />
        </button>
      </div>
      <Notice error={error} loading={loading} notice={notice} />
      <div className="table-scroll">
        <table className="catalog" role="treegrid" aria-label="Qruplaşdırılmış məhsul kataloqu">
          <thead>
            <tr>
              <th>Məhsul / qrup</th>
              <th className="numeric">Qiymət · AZN</th>
              <th>Mətbəx</th>
              <th>Status</th>
              <th className="card-column">Kart</th>
            </tr>
          </thead>
          <tbody>
            {visibleGroups.map(({ category, products }) => {
              const key = `c:${category}`;
              const open = search !== "" || folds.has(category);
              return (
                <GroupRows
                  key={key}
                  {...{ category, products, open, selected, setSelected, canEdit }}
                  toggle={() => toggle(category)}
                  edit={product => { if (canEdit) setForm({ product }); }}
                />
              );
            })}
            {!visibleCount && !loading ? (
              <tr>
                <td colSpan="5" className="empty">{error ? "Siyahı əlçatan deyil." : "Məhsul tapılmadı."}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <footer className="status-strip">
        <span>{visibleGroups.length} qrup · {visibleCount} məhsul</span>
        {activeProduct || activeGroup ? <span className="selected-label">{activeProduct?.name ?? activeGroup}</span> : null}
      </footer>
      {form && canEdit ? (
        <ProductForm
          product={form.product}
          categories={categories}
          close={() => setForm(null)}
          saved={data => {
            setForm(null);
            setQuery("");
            setFilter("");
            setFolds(previous => new Set([...previous, data.category]));
            setNotice("Məhsul saxlanıldı.");
            reload();
          }}
        />
      ) : null}
    </section>
  );
}

function GroupRows({ category, products, open, selected, setSelected, toggle, edit, canEdit }) {
  const groupKey = `c:${category}`;
  return (
    <>
      <tr
        className="group-row"
        tabIndex={0}
        data-key={groupKey}
        data-selected={selected === groupKey}
        aria-expanded={open}
        aria-level={1}
        aria-selected={selected === groupKey}
        onFocus={() => setSelected(groupKey)}
        onClick={() => setSelected(groupKey)}
        onDoubleClick={toggle}
        onKeyDown={event => activateTableRow(event, toggle)}
      >
        <td>
          <span className="group-label">
            <span className="tree-indicator" aria-hidden="true"><Icon name="chevron" /></span>
            <Icon name="folder" /><strong>{category}</strong><span className="muted">{products.length}</span>
          </span>
        </td>
        <td colSpan="4" />
      </tr>
      {open && products.map(product => {
        const key = `p:${product.id}`;
        return (
          <tr
            key={product.id}
            data-key={key}
            tabIndex={0}
            data-selected={selected === key}
            aria-level={2}
            aria-selected={selected === key}
            onFocus={() => setSelected(key)}
            onClick={() => setSelected(key)}
            onDoubleClick={() => edit(product)}
            onKeyDown={event => activateTableRow(event, () => edit(product))}
          >
            <td className="product-name">{product.name}</td>
            <td className="numeric">{amountText(product.price)}</td>
            <td>{product.sendToKitchen ? "Göndərilir" : "—"}</td>
            <td><span className={product.active ? "tag active" : "tag"}>{product.active ? "Aktiv" : "Passiv"}</span></td>
            <td className="card-column">
              {canEdit ? (
                <button
                  type="button"
                  className="ellipsis"
                  aria-label={`${product.name} kartını aç`}
                  onClick={event => {
                    event.stopPropagation();
                    setSelected(key);
                    edit(product);
                  }}
                >
                  ···
                </button>
              ) : (
                <span className="muted-cell">—</span>
              )}
            </td>
          </tr>
        );
      })}
    </>
  );
}

function Sales({ currentUser, fallbackNav }) {
  const canView = ROUTES.sales.canView(currentUser);
  const { items, loading, error, errorStatus, reload } = useList("/api/sales", canView);
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState("");

  if (!canView || errorStatus === 403) {
    return (
      <ForbiddenView
        message={errorStatus === 403 ? error : "Satış siyahısına baxmaq üçün «Hesabat → Satış» icazəsi tələb olunur."}
        roleName={currentUser?.roleName}
        fallbackRoute={fallbackNav?.route}
        fallbackLabel={fallbackNav?.label}
      />
    );
  }

  const sales = [...items]
    .filter(sale => {
      const text = `${saleNumber(sale)} Masa ${sale.tableId} ${sale.waiterName ?? ""} ${paymentText(sale.paymentMethod)}`;
      return localText(text).includes(localText(query.trim()));
    })
    .sort((left, right) => Date.parse(right.closedAt) - Date.parse(left.closedAt));
  const current = sales.find(sale => sale.id === selection) ?? sales[0];
  const total = sales.reduce((cents, sale) => cents + Math.round(Number(sale.total) * 100), 0) / 100;

  return (
    <section className="workspace" aria-label="Satışlar">
      <div className="toolbar">
        <Search value={query} onChange={setQuery} label="Çek, masa, ofisiant və ya ödəniş növü" />
        <button className="icon-btn" type="button" onClick={reload} disabled={loading} title="Satışları yenilə" aria-label="Satışları yenilə">
          <Icon name="refresh" />
        </button>
      </div>
      <Notice error={error} loading={loading} />
      <div className="sales-split">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Tarix / saat</th>
                <th>Masa</th>
                <th>Ofisiant</th>
                <th>Ödəniş</th>
                <th className="numeric">Məbləğ · AZN</th>
              </tr>
            </thead>
            <tbody>
              {sales.map(sale => (
                <tr
                  key={sale.id}
                  tabIndex={0}
                  data-selected={current?.id === sale.id}
                  onClick={() => setSelection(sale.id)}
                  onFocus={() => setSelection(sale.id)}
                >
                  <td><time dateTime={sale.closedAt}>{dateTime.format(new Date(sale.closedAt))}</time></td>
                  <td>Masa {sale.tableId}</td>
                  <td>{sale.waiterName || "—"}</td>
                  <td>{paymentText(sale.paymentMethod)}</td>
                  <td className="numeric">{amountText(sale.total)}</td>
                </tr>
              ))}
              {!sales.length && !loading ? (
                <tr>
                  <td colSpan="5" className="empty">{error ? "Siyahı əlçatan deyil." : "Satış tapılmadı."}</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <aside className="sale-detail" aria-label="Çek məlumatı">
          {current ? (
            <>
              <header className="sale-detail-head">
                <h2>Çek · Masa {current.tableId}</h2>
                <p className="receipt-id" title={saleNumber(current)}>{saleNumber(current)}</p>
                <p>
                  {dateTime.format(new Date(current.closedAt))} · {paymentText(current.paymentMethod)}
                  {current.waiterName ? ` · Ofisiant: ${current.waiterName}` : ""}
                </p>
              </header>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Məhsul</th>
                      <th className="numeric">Say</th>
                      <th className="numeric">Qiymət</th>
                      <th className="numeric">Məbləğ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(current.lines ?? []).map((line, index) => (
                      <tr key={`${line.productId}-${index}`}>
                        <td>{line.name}</td>
                        <td className="numeric">{line.quantity}</td>
                        <td className="numeric">{amountText(line.unitPrice)}</td>
                        <td className="numeric">{amountText(line.unitPrice * line.quantity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <footer className="sale-total">
                <span>Yekun</span>
                <strong>{moneyText(current.total)}</strong>
              </footer>
            </>
          ) : null}
        </aside>
      </div>
      <footer className="status-strip">
        <span>{sales.length} çek</span>
        <strong>{moneyText(total)}</strong>
      </footer>
    </section>
  );
}

function Cancellations({ currentUser, fallbackNav }) {
  const canView = ROUTES.cancellations.canView(currentUser);
  const { items, loading, error, errorStatus, reload } = useList("/api/cancellations", canView);
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState("");

  if (!canView || errorStatus === 403) {
    return (
      <ForbiddenView
        message={errorStatus === 403 ? error : "Ləğv tarixçəsinə baxmaq üçün «Hesabat → Satış» və ya «Ləğv tarixçəsi» icazəsi tələb olunur."}
        roleName={currentUser?.roleName}
        fallbackRoute={fallbackNav?.route}
        fallbackLabel={fallbackNav?.label}
      />
    );
  }

  const kindLabel = kind => (kind === "order" ? "Sifariş" : "Məhsul");
  const audits = [...items]
    .filter(audit => {
      const q = localText(query.trim());
      if (!q) return true;
      const itemNames = (audit.items ?? []).map(line => line.name).join(" ");
      const text = `${audit.id} ${audit.tableName || `Masa ${audit.tableId}`} ${kindLabel(audit.kind)} ${audit.actorName} ${audit.approverName ?? "Öz səlahiyyəti"} ${audit.reason} ${itemNames}`;
      return localText(text).includes(q);
    })
    .sort((left, right) => Date.parse(right.cancelledAt) - Date.parse(left.cancelledAt));
  const current = audits.find(audit => audit.id === selection) ?? audits[0];
  const total = audits.reduce((cents, audit) => cents + Math.round(Number(audit.totalAmount) * 100), 0) / 100;

  return (
    <section className="workspace" aria-label="Ləğv tarixçəsi">
      <div className="toolbar">
        <Search value={query} onChange={setQuery} label="Masa, icraçı, menecer və ya səbəb axtar" />
        <button className="icon-btn" type="button" onClick={reload} disabled={loading} title="Ləğv tarixçəsini yenilə" aria-label="Ləğv tarixçəsini yenilə">
          <Icon name="refresh" />
        </button>
      </div>
      <Notice error={error} loading={loading} />
      <div className="sales-split cancellations-split">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Tarix / saat</th>
                <th>Növ</th>
                <th>Masa</th>
                <th>İcraçı</th>
                <th>Təsdiq</th>
                <th>Səbəb</th>
                <th className="numeric">Məbləğ · AZN</th>
              </tr>
            </thead>
            <tbody>
              {audits.map(audit => (
                <tr
                  key={audit.id}
                  tabIndex={0}
                  data-key={audit.id}
                  data-selected={current?.id === audit.id}
                  aria-selected={current?.id === audit.id}
                  onClick={() => setSelection(audit.id)}
                  onFocus={() => setSelection(audit.id)}
                  onKeyDown={event => activateTableRow(event, () => setSelection(audit.id))}
                >
                  <td><time dateTime={audit.cancelledAt}>{dateTime.format(new Date(audit.cancelledAt))}</time></td>
                  <td>
                    <span className={audit.kind === "order" ? "cancel-kind-tag order" : "cancel-kind-tag item"}>
                      {kindLabel(audit.kind)}
                    </span>
                  </td>
                  <td>{audit.tableName || `Masa ${audit.tableId}`}</td>
                  <td>{audit.actorName}</td>
                  <td className={audit.approverName ? undefined : "muted-cell"}>
                    {audit.approverName || "Öz səlahiyyəti"}
                  </td>
                  <td className="cancel-reason-cell" title={audit.reason}>{audit.reason}</td>
                  <td className="numeric">{amountText(audit.totalAmount)}</td>
                </tr>
              ))}
              {!audits.length && !loading ? (
                <tr>
                  <td colSpan="7" className="empty">{error ? "Siyahı əlçatan deyil." : "Ləğv qeydi tapılmadı."}</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <aside className="sale-detail" aria-label="Ləğv detalı">
          {current ? (
            <>
              <header className="sale-detail-head">
                <h2>{kindLabel(current.kind)} ləğvi · {current.tableName || `Masa ${current.tableId}`}</h2>
                <p className="receipt-id" title={current.id}>{current.id}</p>
                <p>{dateTime.format(new Date(current.cancelledAt))} · İcraçı: {current.actorName}</p>
                <p>Təsdiq: {current.approverName || "Öz səlahiyyəti"}</p>
                <p className="cancel-reason-detail">Səbəb: <strong>{current.reason}</strong></p>
              </header>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Məhsul</th>
                      <th className="numeric">Ləğv sayı</th>
                      <th className="numeric">Mətbəxə gedən</th>
                      <th className="numeric">Qiymət</th>
                      <th className="numeric">Məbləğ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(current.items ?? []).map((line, index) => (
                      <tr key={`${line.productId}-${index}`}>
                        <td>{line.name}</td>
                        <td className="numeric">{line.quantity}</td>
                        <td className="numeric">{line.sentQuantity}</td>
                        <td className="numeric">{amountText(line.unitPrice)}</td>
                        <td className="numeric">{amountText(line.unitPrice * line.quantity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <footer className="sale-total cancel-total">
                <span>Ləğv məbləği</span>
                <strong>{moneyText(current.totalAmount)}</strong>
              </footer>
            </>
          ) : null}
        </aside>
      </div>
      <footer className="status-strip">
        <span>{audits.length} ləğv qeydi</span>
        <strong>{moneyText(total)}</strong>
      </footer>
    </section>
  );
}

function App() {
  const [authState, setAuthState] = useState("booting");
  const [bootError, setBootError] = useState("");
  const [sessionNotice, setSessionNotice] = useState("");
  const [user, setUser] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const [hashRoute, setHashRoute] = useState(() => parseHashRoute(location.hash));
  const [sidebar, setSidebar] = useState(true);
  const [personalOpen, setPersonalOpen] = useState(() => PERSONAL_ROUTES.includes(parseHashRoute(location.hash)));

  const checkSession = useCallback(async () => {
    setAuthState("booting");
    setBootError("");
    try {
      const status = await request("/api/auth/status", { suppressUnauthorized: true });
      if (status?.setupRequired) {
        setUser(null);
        setAuthState("setup");
        return;
      }
      try {
        const me = await request("/api/auth/me", { suppressUnauthorized: true });
        setUser(me);
        setAuthState("authenticated");
      } catch (meErr) {
        if (meErr.status === 401) {
          clearAuthToken();
          setUser(null);
          setAuthState("login");
        } else {
          setBootError(meErr.message);
          setAuthState("boot-error");
        }
      }
    } catch (err) {
      setBootError(err.message);
      setAuthState("boot-error");
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    setUnauthorizedHandler(message => {
      setUser(null);
      setSessionNotice(message || "Sessiya müddəti bitib. Yenidən daxil olun.");
      setAuthState("login");
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute(location.hash);
      setHashRoute(parsed);
      if (PERSONAL_ROUTES.includes(parsed)) {
        setPersonalOpen(true);
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const me = await request("/api/auth/me");
      if (me) setUser(me);
    } catch {
      // 401 is handled automatically by unauthorizedHandler.
    }
  }, []);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await request("/api/auth/logout", { method: "POST", suppressUnauthorized: true });
    } catch {
      // Proceed to clear local session state regardless.
    } finally {
      clearAuthToken();
      setUser(null);
      setSessionNotice("");
      setAuthState("login");
      setLoggingOut(false);
    }
  }

  function handleAuthenticated(session) {
    const authUser = session?.user ?? null;
    setUser(authUser);
    setSessionNotice("");
    setAuthState("authenticated");

    const parsed = parseHashRoute(location.hash);
    if (!parsed && authUser) {
      const preferred = firstAllowedRoute(authUser) ?? "products";
      if (PERSONAL_ROUTES.includes(preferred)) setPersonalOpen(true);
    }
  }

  if (authState === "booting" || authState === "boot-error") {
    return <AuthBootView error={bootError} onRetry={checkSession} />;
  }
  if (authState === "setup") {
    return (
      <SetupView
        onAuthenticated={handleAuthenticated}
        onAlreadySetup={() => {
          setSessionNotice("İlkin administrator artıq mövcuddur. Giriş məlumatlarınızla daxil olun.");
          setAuthState("login");
        }}
      />
    );
  }
  if (authState !== "authenticated" || !user) {
    return <LoginView sessionNotice={sessionNotice} onAuthenticated={handleAuthenticated} />;
  }

  const defaultRoute = firstAllowedRoute(user) ?? "products";
  const route = hashRoute ?? defaultRoute;
  const routeMeta = ROUTES[route] ?? ROUTES.products;
  const fallbackRoute = firstAllowedRoute(user);
  const fallbackNav = fallbackRoute && fallbackRoute !== route
    ? { route: fallbackRoute, label: ROUTES[fallbackRoute].label }
    : null;

  const canProducts = ROUTES.products.canView(user);
  const canSales = ROUTES.sales.canView(user);
  const canCancellations = ROUTES.cancellations.canView(user);
  const allowedPersonalRoutes = PERSONAL_ROUTES.filter(key => ROUTES[key].canView(user));
  const hasAnyPersonal = allowedPersonalRoutes.length > 0;
  const isPersonalActive = PERSONAL_ROUTES.includes(route);
  const hasAnyNav = canProducts || canSales || canCancellations || hasAnyPersonal;

  function handlePersonalClick() {
    const target = allowedPersonalRoutes[0];
    if (!target) return;
    if (!sidebar) {
      setPersonalOpen(true);
      location.hash = `#${target}`;
      return;
    }
    if (!isPersonalActive) {
      setPersonalOpen(true);
      location.hash = `#${target}`;
      return;
    }
    setPersonalOpen(value => !value);
  }

  return (
    <div className="shell" data-sidebar={sidebar}>
      <header className="topbar">
        <button
          className="brand"
          type="button"
          aria-expanded={sidebar}
          aria-controls="sidebar"
          aria-label={sidebar ? "Yan menyunu yığ" : "Yan menyunu aç"}
          onClick={() => setSidebar(value => !value)}
        >
          <img alt="PROMAR" src={sidebar ? "/promar-on.png" : "/promar-off.png"} />
        </button>

        <h1 className="topbar-title">
          {routeMeta.group ? (
            <>
              <span className="title-crumb">{routeMeta.group}</span>
              <span className="title-sep" aria-hidden="true">/</span>
            </>
          ) : null}
          <span>{routeMeta.label}</span>
        </h1>

        <div className="topbar-right">
          <div className="user-pill" title={`${user.employeeName} · ${user.roleName}`}>
            <Icon name="person" className="user-pill-icon" />
            <span className="user-name">{user.employeeName}</span>
            <span className="user-role">{user.roleName}</span>
          </div>
          <button
            className="logout-btn"
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title="Sistemdən çıx"
          >
            <Icon name="logout" />
            <span>{loggingOut ? "Çıxılır…" : "Çıxış"}</span>
          </button>
        </div>
      </header>

      <nav id="sidebar" aria-label="Əsas menyu">
        {canProducts ? (
          <a
            className="nav-link"
            href="#products"
            aria-label="Məhsullar"
            aria-current={route === "products" ? "page" : undefined}
            title="Məhsullar"
          >
            <Icon name="qr" />
            <span>Məhsullar</span>
          </a>
        ) : null}

        {canSales ? (
          <a
            className="nav-link"
            href="#sales"
            aria-label="Satışlar"
            aria-current={route === "sales" ? "page" : undefined}
            title="Satışlar"
          >
            <Icon name="receipt" />
            <span>Satışlar</span>
          </a>
        ) : null}

        {canCancellations ? (
          <a
            className="nav-link"
            href="#cancellations"
            aria-label="Ləğv tarixçəsi"
            aria-current={route === "cancellations" ? "page" : undefined}
            title="Ləğv tarixçəsi"
          >
            <Icon name="cancel" />
            <span>Ləğv tarixçəsi</span>
          </a>
        ) : null}

        {hasAnyPersonal ? (
          <div className="nav-section">
            <button
              type="button"
              className={isPersonalActive ? "nav-parent active" : "nav-parent"}
              aria-label="Personal"
              title="Personal"
              aria-controls="personal-subnav"
              aria-expanded={sidebar && personalOpen}
              aria-current={isPersonalActive && (!sidebar || !personalOpen) ? "page" : undefined}
              onClick={handlePersonalClick}
            >
              <Icon name="team" />
              <span>Personal</span>
              <Icon name="chevron" className="nav-chevron" />
            </button>
            <div id="personal-subnav" className="nav-children" hidden={!sidebar || !personalOpen}>
              {allowedPersonalRoutes.map(subRoute => (
                <a
                  key={subRoute}
                  className="nav-sub-link"
                  href={`#${subRoute}`}
                  aria-current={route === subRoute ? "page" : undefined}
                >
                  {ROUTES[subRoute].label}
                </a>
              ))}
            </div>
          </div>
        ) : null}

        {!hasAnyNav ? (
          <p className="nav-empty-hint">Bu rol üçün aktiv menyu bölməsi yoxdur.</p>
        ) : null}
      </nav>

      <main>
        {route === "sales" ? (
          <Sales currentUser={user} fallbackNav={fallbackNav} />
        ) : route === "cancellations" ? (
          <Cancellations currentUser={user} fallbackNav={fallbackNav} />
        ) : route === "employees" ? (
          <EmployeesView currentUser={user} onSessionChange={refreshMe} fallbackNav={fallbackNav} />
        ) : route === "users" ? (
          <UsersView currentUser={user} onSessionChange={refreshMe} fallbackNav={fallbackNav} />
        ) : route === "roles" ? (
          <RolesView currentUser={user} onSessionChange={refreshMe} fallbackNav={fallbackNav} />
        ) : (
          <Catalog currentUser={user} fallbackNav={fallbackNav} />
        )}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
