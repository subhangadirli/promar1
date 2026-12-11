import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { request } from "./api";
import "./style.css";

const money = new Intl.NumberFormat("az-Latn-AZ", {
  minimumFractionDigits: 2, maximumFractionDigits: 2
});
const dateTime = new Intl.DateTimeFormat("az-AZ", {
  dateStyle: "short", timeStyle: "short"
});
const localText = value => String(value ?? "").toLocaleLowerCase("az-AZ");
const amountText = amount => money.formatToParts(amount).map(part => {
  if (part.type === "decimal") return ",";
  if (part.type === "group") return "\u00a0";
  return part.value;
}).join("");
const moneyText = amount => `${amountText(amount)} AZN`;
const paymentText = method => ({ cash: "Nağd", card: "Kart" })[method] ?? method;
const saleNumber = sale => sale.id;
const paths = {
  plus: "M12 5v14M5 12h14",
  search: "m16 16 4 4M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
  chevron: "m9 5 7 7-7 7",
  folder: "M3 6h6l2 2h10v11H3z",
  qr: "M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h3v3M21 14v3m-6 4h6m0-3v3",
  receipt: "m5 3 3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2zM8 9h8m-8 4h8m-8 4h5",
  key: "M15.5 4a4.5 4.5 0 1 1-3.6 7.2L5 18v3H2v-4l7.4-7.4A4.5 4.5 0 0 1 15.5 4ZM17 8.4h.01",
  refresh: "M20 10a8 8 0 0 0-14-5L3 8m0-5v5h5m-4 6a8 8 0 0 0 14 5l3-3m0 5v-5h-5",
  close: "m6 6 12 12M6 18 18 6"
};

function Icon({ name }) {
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

function Dialog({ title, children, close, busy = false }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={dialog} aria-label={title} onCancel={event => {
    event.preventDefault();
    if (!busy) close();
  }}>
    <header className="dialog-head">
      <h2>{title}</h2>
      <button className="icon-btn" type="button" aria-label="Bağla" onClick={close} disabled={busy}><Icon name="close" /></button>
    </header>
    {children}
  </dialog>;
}

function useList(path, key) {
  const [items, setItems] = useState([]);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setError("");
    request(path, { key, signal: abort.signal }).then(setItems, error => {
      if (error.name !== "AbortError") setError(error.message);
    }).finally(() => {
      if (!abort.signal.aborted) setLoading(false);
    });
    return () => abort.abort();
  }, [path, key, version]);
  return { items, loading, error, reload: () => setVersion(value => value + 1) };
}

function Search({ value, onChange, label }) {
  return <label className="search">
    <Icon name="search" />
    <input type="search" aria-label={label} placeholder={label} value={value} onChange={event => onChange(event.target.value)} />
  </label>;
}

function Notice({ error, loading, notice }) {
  if (error) return <div className="notice error" role="alert">{error}</div>;
  if (loading || notice) return <div className="notice" role="status">{loading ? "Yüklənir…" : notice}</div>;
  return null;
}

function ProductForm({ product, categories, close, saved, accessKey }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    const form = new FormData(event.currentTarget);
    const name = form.get("name").trim();
    const category = form.get("category").trim();
    const value = form.get("price").trim().replace(",", ".");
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
      await request(product ? `/api/products/${encodeURIComponent(product.id)}` : "/api/products",
        { method: product ? "PUT" : "POST", data, key: accessKey });
      saved(data);
    } catch (error) {
      setError(error.message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <Dialog title={product ? "Məhsul kartı" : "Yeni məhsul"} close={close} busy={busy}>
    <form onSubmit={submit}>
      <fieldset disabled={busy} className="form-fields">
        <label className="wide">Məhsul adı<input name="name" defaultValue={product?.name} required maxLength={140} autoFocus /></label>
        <label>Qrup<input name="category" list="catalog-groups" defaultValue={product?.category} required maxLength={100} /></label>
        <datalist id="catalog-groups">{categories.map(category => <option value={category} key={category} />)}</datalist>
        <label>Satış qiyməti · AZN<input name="price" inputMode="decimal" defaultValue={product ? String(product.price).replace(".", ",") : ""} required /></label>
        <label className="checkbox"><input type="checkbox" name="sendToKitchen" defaultChecked={product?.sendToKitchen} /> Mətbəxə göndər</label>
        <label className="checkbox"><input type="checkbox" name="active" defaultChecked={product?.active ?? true} /> Aktiv</label>
      </fieldset>
      <Notice error={error} />
      <footer className="dialog-footer">
        <button type="button" onClick={close} disabled={busy}>İmtina</button>
        <button className="primary" disabled={busy}>{busy ? "Saxlanılır…" : "Yadda saxla"}</button>
      </footer>
    </form>
  </Dialog>;
}

function Catalog({ accessKey }) {
  const { items, loading, error, reload } = useList("/api/catalog", accessKey);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [folds, setFolds] = useState(new Set());
  const [selected, setSelected] = useState("");
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState("");
  const categories = [...new Set(items.map(product => product.category))];
  const search = localText(query.trim());
  const visibleGroups = categories.filter(category => filter === "" || category === filter)
    .map(category => ({
      category,
      products: items.filter(product => product.category === category &&
        (!search || localText(category).includes(search) || localText(product.name).includes(search)))
    })).filter(group => group.products.length);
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

  function activateRow(event, action) {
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

  return <section className="workspace" aria-label="Məhsullar">
    <div className="toolbar">
      <button className="primary" onClick={() => setForm({})}><Icon name="plus" /> Yeni məhsul</button>
      <Search value={query} onChange={setQuery} label="Məhsul və ya qrup axtar" />
      <label className="control-select"><span>Qrup</span><select aria-label="Qrupu süzgəcdən keçir" value={filter} onChange={event => setFilter(event.target.value)}>
        <option value="">Bütün qruplar</option>{categories.map(category => <option key={category}>{category}</option>)}
      </select></label>
      <button className="icon-btn" onClick={reload} disabled={loading} title="Kataloqu yenilə" aria-label="Kataloqu yenilə"><Icon name="refresh" /></button>
    </div>
    <Notice error={error} loading={loading} notice={notice} />
    <div className="table-scroll">
      <table className="catalog" role="treegrid" aria-label="Qruplaşdırılmış məhsul kataloqu">
        <thead><tr><th>Məhsul / qrup</th><th className="numeric">Qiymət · AZN</th><th>Mətbəx</th><th>Status</th><th className="card-column">Kart</th></tr></thead>
        <tbody>
          {visibleGroups.map(({ category, products }) => {
            const key = `c:${category}`;
            const open = search !== "" || folds.has(category);
            return <GroupRows key={key} {...{ category, products, open, selected, setSelected, activateRow }}
              toggle={() => toggle(category)} edit={product => setForm({ product })} />;
          })}
          {!visibleCount && !loading && <tr><td colSpan="5" className="empty">{error ? "Siyahı əlçatan deyil." : "Məhsul tapılmadı."}</td></tr>}
        </tbody>
      </table>
    </div>
    <footer className="status-strip">
      <span>{visibleGroups.length} qrup · {visibleCount} məhsul</span>
      {activeProduct || activeGroup ? <span className="selected-label">{activeProduct?.name ?? activeGroup}</span> : null}
    </footer>
    {form && <ProductForm product={form.product} accessKey={accessKey} categories={categories} close={() => setForm(null)}
      saved={data => {
        setForm(null);
        setQuery("");
        setFilter("");
        setFolds(previous => new Set([...previous, data.category]));
        setNotice("Məhsul saxlanıldı.");
        reload();
      }} />}
  </section>;
}

function GroupRows({ category, products, open, selected, setSelected, activateRow, toggle, edit }) {
  const groupKey = `c:${category}`;
  return <>
    <tr className="group-row" tabIndex={0} data-key={groupKey} data-selected={selected === groupKey}
      aria-expanded={open} aria-level={1} aria-selected={selected === groupKey}
      onFocus={() => setSelected(groupKey)} onClick={() => setSelected(groupKey)} onDoubleClick={toggle}
      onKeyDown={event => activateRow(event, toggle)}>
      <td><span className="group-label">
        <span className="tree-indicator" aria-hidden="true"><Icon name="chevron" /></span>
        <Icon name="folder" /><strong>{category}</strong><span className="muted">{products.length}</span>
      </span></td><td colSpan="4" />
    </tr>
    {open && products.map(product => {
      const key = `p:${product.id}`;
      return <tr key={product.id} data-key={key} tabIndex={0} data-selected={selected === key}
        aria-level={2} aria-selected={selected === key}
        onFocus={() => setSelected(key)} onClick={() => setSelected(key)} onDoubleClick={() => edit(product)}
        onKeyDown={event => activateRow(event, () => edit(product))}>
        <td className="product-name">{product.name}</td>
        <td className="numeric">{amountText(product.price)}</td>
        <td>{product.sendToKitchen ? "Göndərilir" : "—"}</td>
        <td><span className={product.active ? "tag active" : "tag"}>{product.active ? "Aktiv" : "Passiv"}</span></td>
        <td className="card-column"><button className="ellipsis" aria-label={`${product.name} kartını aç`}
          onClick={event => { event.stopPropagation(); setSelected(key); edit(product); }}>···</button></td>
      </tr>;
    })}
  </>;
}

function Sales({ accessKey }) {
  const { items, loading, error, reload } = useList("/api/sales", accessKey);
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState("");
  const sales = [...items].filter(sale => {
    const text = `${saleNumber(sale)} Masa ${sale.tableId} ${paymentText(sale.paymentMethod)}`;
    return localText(text).includes(localText(query.trim()));
  }).sort((left, right) => Date.parse(right.closedAt) - Date.parse(left.closedAt));
  const current = sales.find(sale => sale.id === selection) ?? sales[0];
  const total = sales.reduce((cents, sale) => cents + Math.round(Number(sale.total) * 100), 0) / 100;

  return <section className="workspace" aria-label="Satışlar">
    <div className="toolbar">
      <Search value={query} onChange={setQuery} label="Çek, masa və ya ödəniş növü" />
      <button className="icon-btn" onClick={reload} disabled={loading} title="Satışları yenilə" aria-label="Satışları yenilə"><Icon name="refresh" /></button>
    </div>
    <Notice error={error} loading={loading} />
    <div className="sales-split">
      <div className="table-scroll">
        <table>
          <thead><tr><th>Tarix / saat</th><th>Masa</th><th>Ödəniş</th><th className="numeric">Məbləğ · AZN</th></tr></thead>
          <tbody>
            {sales.map(sale => <tr key={sale.id} tabIndex={0} data-selected={current?.id === sale.id}
              onClick={() => setSelection(sale.id)} onFocus={() => setSelection(sale.id)}>
              <td><time dateTime={sale.closedAt}>{dateTime.format(new Date(sale.closedAt))}</time></td>
              <td>Masa {sale.tableId}</td><td>{paymentText(sale.paymentMethod)}</td><td className="numeric">{amountText(sale.total)}</td>
            </tr>)}
            {!sales.length && !loading && <tr><td colSpan="4" className="empty">{error ? "Siyahı əlçatan deyil." : "Satış tapılmadı."}</td></tr>}
          </tbody>
        </table>
      </div>
      <aside className="sale-detail" aria-label="Çek məlumatı">
        {current && <>
          <header className="sale-detail-head">
            <h2>Çek · Masa {current.tableId}</h2>
            <p className="receipt-id" title={saleNumber(current)}>{saleNumber(current)}</p>
            <p>{dateTime.format(new Date(current.closedAt))} · {paymentText(current.paymentMethod)}</p>
          </header>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Məhsul</th><th className="numeric">Say</th><th className="numeric">Qiymət</th><th className="numeric">Məbləğ</th></tr></thead>
              <tbody>{(current.lines ?? []).map(line => <tr key={line.productId}>
                <td>{line.name}</td><td className="numeric">{line.quantity}</td>
                <td className="numeric">{amountText(line.unitPrice)}</td>
                <td className="numeric">{amountText(line.unitPrice * line.quantity)}</td>
              </tr>)}</tbody>
            </table>
          </div>
          <footer className="sale-total"><span>Yekun</span><strong>{moneyText(current.total)}</strong></footer>
        </>}
      </aside>
    </div>
    <footer className="status-strip"><span>{sales.length} çek</span><strong>{moneyText(total)}</strong></footer>
  </section>;
}

function AccessKeyForm({ close, saved }) {
  return <Dialog title="Servis açarı" close={close}>
    <form onSubmit={event => {
      event.preventDefault();
      saved(new FormData(event.currentTarget).get("key").trim());
    }}>
      <div className="form-fields">
        <label className="wide">Bu sessiyanın açarı<input name="key" type="password" autoComplete="off" autoFocus /></label>
      </div>
      <footer className="dialog-footer">
        <button type="button" onClick={close}>İmtina</button>
        <button className="primary">Tətbiq et</button>
      </footer>
    </form>
  </Dialog>;
}

function App() {
  const readRoute = () => location.hash === "#sales" ? "sales" : "products";
  const [route, setRoute] = useState(readRoute);
  const [sidebar, setSidebar] = useState(true);
  const [accessKey, setAccessKey] = useState("");
  const [keyForm, setKeyForm] = useState(false);
  useEffect(() => {
    const change = () => setRoute(readRoute());
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  return <div className="shell" data-sidebar={sidebar}>
    <header className="topbar">
      <button className="brand" type="button" aria-expanded={sidebar} aria-controls="sidebar"
        aria-label={sidebar ? "Yan menyunu yığ" : "Yan menyunu aç"} onClick={() => setSidebar(value => !value)}>
        <img alt="PROMAR" src={sidebar ? "/promar-on.png" : "/promar-off.png"} />
      </button>
      <h1>{route === "sales" ? "Satışlar" : "Məhsullar"}</h1>
      <button className="top-action" onClick={() => setKeyForm(true)}><Icon name="key" /> Servis açarı</button>
    </header>
    <nav id="sidebar" aria-label="Əsas menyu">
      <a href="#products" aria-label="Məhsullar" aria-current={route === "products" ? "page" : undefined} title="Məhsullar"><Icon name="qr" /><span>Məhsullar</span></a>
      <a href="#sales" aria-label="Satışlar" aria-current={route === "sales" ? "page" : undefined} title="Satışlar"><Icon name="receipt" /><span>Satışlar</span></a>
    </nav>
    <main>{route === "sales" ? <Sales accessKey={accessKey} /> : <Catalog accessKey={accessKey} />}</main>
    {keyForm && <AccessKeyForm close={() => setKeyForm(false)} saved={value => { setAccessKey(value); setKeyForm(false); }} />}
  </div>;
}

createRoot(document.getElementById("root")).render(<App />);
