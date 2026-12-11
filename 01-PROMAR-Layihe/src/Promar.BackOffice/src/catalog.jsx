import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { request } from "./api";
import { DesktopPicker, RowActionMenu } from "./desktop-controls";
import {
  ForbiddenView,
  Icon,
  Notice,
  formatSerial6,
  hasAnyPermission,
  hasPermission,
  localText
} from "./shared";

export const PRODUCT_TYPE_READY = "Hazır məhsul";
export const PRODUCT_TYPE_PRODUCTION = "İstehsal";
export const PRODUCT_TYPE_RAW = "Xammal";

export const PRODUCT_TYPES = [PRODUCT_TYPE_READY, PRODUCT_TYPE_PRODUCTION, PRODUCT_TYPE_RAW];

export const TYPE_ROUTES = [
  { route: "ready", type: PRODUCT_TYPE_READY, perm: "bo.ready" },
  { route: "production", type: PRODUCT_TYPE_PRODUCTION, perm: "bo.production" },
  { route: "raw", type: PRODUCT_TYPE_RAW, perm: "bo.raw" }
];

export const PRODUCT_VIEW_PERMS = ["bo.products", "bo.ready", "bo.production", "bo.raw"];

const UNITS = ["Ədəd", "kq", "qram", "litr", "ml", "porsiya", "set"];
const WAREHOUSES = ["Əsas anbar", "Mətbəx anbarı", "Bar anbarı"];
const GROUP_PRINTER_LABELS = {
  "": "Təyin edilməyib",
  kitchen: "Mətbəx",
  bar: "Bar"
};
const PRODUCT_PRINTER_LABELS = {
  kitchen: "Mətbəx",
  bar: "Bar",
  none: "Çap edilməsin"
};

const PHOTO_MAX_CHARS = 350_000;
const PHOTO_TARGET_CHARS = 335_000;
const PHOTO_REGEX = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

const moneyFormatter = new Intl.NumberFormat("az-Latn-AZ", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

export function formatCatalogAmount(amount) {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return "0,00";
  return moneyFormatter
    .formatToParts(num)
    .map(part => {
      if (part.type === "decimal") return ",";
      if (part.type === "group") return "\u00a0";
      return part.value;
    })
    .join("");
}

function formatPriceInput(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "";
  return num.toFixed(2).replace(".", ",");
}

function parsePriceInput(raw) {
  const clean = String(raw ?? "").trim().replace(/\s+/g, "").replace(",", ".");
  if (!clean || !/^\d+(?:\.\d{1,2})?$/.test(clean)) return NaN;
  const num = Number(clean);
  if (!Number.isFinite(num) || num < 0 || num > 999_999_999.99) return NaN;
  return num;
}

function cleanName(value) {
  return String(value ?? "").normalize("NFKC").trim().replace(/\s+/g, " ");
}

function nameKey(value) {
  return localText(cleanName(value));
}

export function normalizeProductType(value) {
  const trimmed = String(value ?? "").trim();
  if (trimmed === PRODUCT_TYPE_PRODUCTION || trimmed === "Yemək / içki (reseptli)" || trimmed === "Yarımfabrikat") {
    return PRODUCT_TYPE_PRODUCTION;
  }
  if (trimmed === PRODUCT_TYPE_RAW) return PRODUCT_TYPE_RAW;
  return PRODUCT_TYPE_READY;
}

function normalizePrinterValue(value) {
  const v = String(value ?? "").trim().toLowerCase();
  if (v === "kitchen" || v === "bar" || v === "none") return v;
  return "inherit";
}

function normalizeGroupPrinter(value) {
  const v = String(value ?? "").trim().toLowerCase();
  return v === "kitchen" || v === "bar" ? v : "";
}

function parseRecipeQty(value) {
  const s = String(value ?? "").trim();
  if (s === "") return "";
  if (!/^\d+(?:[.,]\d{1,4})?$/.test(s)) return null;
  const numeric = Number(s.replace(",", "."));
  return Number.isFinite(numeric) ? s.replace(".", ",") : null;
}

function normalizeRecipeList(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 100).map(item => ({
    name: String(item?.name ?? ""),
    unit: String(item?.unit ?? ""),
    brutto: String(item?.brutto ?? ""),
    netto: String(item?.netto ?? "")
  }));
}

function resolveEffectivePrinterLabel(productPrinter, groupPrinter) {
  const normalized = normalizePrinterValue(productPrinter);
  if (normalized === "kitchen") return { text: "Mətbəx", title: "Məhsul printeri: Mətbəx" };
  if (normalized === "bar") return { text: "Bar", title: "Məhsul printeri: Bar" };
  if (normalized === "none") return { text: "Çap yoxdur", title: "Çap edilməsin" };
  const inherited = normalizeGroupPrinter(groupPrinter);
  if (inherited === "kitchen") return { text: "Mətbəx", title: "Qrupdan götürülür: Mətbəx" };
  if (inherited === "bar") return { text: "Bar", title: "Qrupdan götürülür: Bar" };
  return { text: "—", title: "Qrupdan götürülür: Təyin edilməyib" };
}

export function getAllowedProductTypes(user) {
  if (!user) return new Set();
  if (hasPermission(user, "bo.products")) {
    return new Set(PRODUCT_TYPES);
  }
  const allowed = new Set();
  for (const item of TYPE_ROUTES) {
    if (hasPermission(user, item.perm)) allowed.add(item.type);
  }
  return allowed;
}

export function getAvailableTypeRoutes(products, user) {
  const allowed = getAllowedProductTypes(user);
  const present = new Set();
  for (const product of products) {
    const type = normalizeProductType(product.productType);
    if (allowed.has(type)) present.add(type);
  }
  return TYPE_ROUTES.filter(item => present.has(item.type));
}

export function useCatalogData(enabled) {
  const [products, setProducts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(enabled);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [errorStatus, setErrorStatus] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setProducts([]);
      setGroups([]);
      setLoading(false);
      setLoaded(false);
      setError("");
      setErrorStatus(0);
      return;
    }

    const abort = new AbortController();
    setLoading(true);
    setError("");
    setErrorStatus(0);

    Promise.all([
      request("/api/catalog", { signal: abort.signal, expectArray: true }),
      request("/api/product-groups", { signal: abort.signal, expectArray: true })
    ])
      .then(
        ([catalogItems, groupItems]) => {
          setProducts(catalogItems ?? []);
          setGroups(groupItems ?? []);
          setLoaded(true);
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
  }, [enabled, version]);

  const reload = useCallback(() => {
    setVersion(v => v + 1);
  }, []);

  return {
    products,
    groups,
    loading,
    loaded,
    error,
    errorStatus,
    reload,
    setProducts,
    setGroups
  };
}

async function compressProductPhoto(file) {
  if (!file) throw new Error("Şəkil faylı seçilməyib.");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Yalnız JPG, PNG və ya WebP formatlı şəkil seçin.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Fayl ölçüsü çox böyükdür (maks. 10 MB).");
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Şəkil faylı oxunmadı."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Şəkil formatı zədəlidir və ya dəstəklənmir."));
    image.src = String(dataUrl);
  });

  if (img.naturalWidth > 8192 || img.naturalHeight > 8192 || img.naturalWidth < 1 || img.naturalHeight < 1) {
    throw new Error("Şəklin ölçüsü həddən böyükdür.");
  }

  const attempts = [
    { maxDim: 640, mime: "image/webp", quality: 0.82, opaqueBg: false },
    { maxDim: 640, mime: "image/webp", quality: 0.70, opaqueBg: false },
    { maxDim: 640, mime: "image/webp", quality: 0.58, opaqueBg: false },
    { maxDim: 640, mime: "image/jpeg", quality: 0.82, opaqueBg: true },
    { maxDim: 640, mime: "image/jpeg", quality: 0.68, opaqueBg: true },
    { maxDim: 512, mime: "image/jpeg", quality: 0.68, opaqueBg: true },
    { maxDim: 420, mime: "image/jpeg", quality: 0.56, opaqueBg: true }
  ];

  for (const step of attempts) {
    const scale = Math.min(1, step.maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Şəkil emalı əlçatan deyil.");
    if (step.opaqueBg) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);
    const encoded = canvas.toDataURL(step.mime, step.quality);
    if (encoded.length <= PHOTO_TARGET_CHARS && PHOTO_REGEX.test(encoded)) {
      return encoded;
    }
  }

  throw new Error("Şəkil sıxıldıqdan sonra da 250 KB limitini keçir. Daha yüngül şəkil seçin.");
}

/* ===========================
   1. MƏHSUL KARTI (816px v2)
   =========================== */

function ProductCardModal({
  product,
  groups,
  defaultGroupName,
  defaultProductType,
  canEdit,
  onGroupCreated,
  onClose,
  onSaved
}) {
  const editing = Boolean(product);
  const dialogRef = useRef(null);
  const nameRef = useRef(null);
  const priceRef = useRef(null);
  const groupTriggerRef = useRef(null);
  const fileInputRef = useRef(null);
  const pendingRef = useRef(false);
  const photoTouchedRef = useRef(false);
  const recipeTouchedRef = useRef(false);

  const [name, setName] = useState(product?.name ?? "");
  const [artikul, setArtikul] = useState(product?.artikul ?? "");
  const [unit, setUnit] = useState(product?.unit ?? "");
  const [category, setCategory] = useState(product?.category ?? defaultGroupName ?? "");
  const [productType, setProductType] = useState(
    editing ? normalizeProductType(product?.productType) : normalizeProductType(defaultProductType)
  );
  const [priceText, setPriceText] = useState(editing ? formatPriceInput(product?.price) : "");
  const [warehouse, setWarehouse] = useState(product?.warehouse ?? "");
  const [printer, setPrinter] = useState(editing ? normalizePrinterValue(product?.printer) : "inherit");
  const [sendToKitchen, setSendToKitchen] = useState(Boolean(product?.sendToKitchen));
  const [active, setActive] = useState(product?.active ?? true);
  const [photo, setPhoto] = useState(product?.photo || "");
  const [photoError, setPhotoError] = useState("");
  const [loadingDetails, setLoadingDetails] = useState(editing);
  const [recipe, setRecipe] = useState(() => normalizeRecipeList(product?.recipe));
  const [initialRecipe, setInitialRecipe] = useState(() => normalizeRecipeList(product?.recipe));
  const [error, setError] = useState("");
  const [invalidField, setInvalidField] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    el.showModal();
    requestAnimationFrame(() => nameRef.current?.focus({ preventScroll: true }));
    return () => {
      if (el.open) el.close();
    };
  }, []);

  // Load full ProductDto (including base64 photo & full recipe) when opening an existing product card
  useEffect(() => {
    if (!editing || !product?.id) return undefined;
    const abort = new AbortController();
    setLoadingDetails(true);
    request(`/api/products/${encodeURIComponent(product.id)}`, { signal: abort.signal })
      .then(full => {
        if (!full || abort.signal.aborted) return;
        const fullRecipe = normalizeRecipeList(full.recipe);
        setInitialRecipe(fullRecipe);
        if (!photoTouchedRef.current) {
          setPhoto(full.photo || "");
        }
        if (!recipeTouchedRef.current) {
          setRecipe(fullRecipe);
        }
      })
      .catch(err => {
        if (err.name !== "AbortError") {
          setPhotoError(prev => prev || "Məhsul təfərrüatları tam yüklənmədi.");
        }
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoadingDetails(false);
      });
    return () => abort.abort();
  }, [editing, product?.id]);

  const groupOptions = useMemo(() => {
    const list = groups.map(g => ({ value: g.name, label: g.name, icon: "folder" }));
    if (category && !list.some(item => nameKey(item.value) === nameKey(category))) {
      list.unshift({ value: category, label: category, icon: "folder" });
    }
    return list;
  }, [groups, category]);

  const selectedGroupObj = useMemo(
    () => groups.find(g => nameKey(g.name) === nameKey(category)) ?? null,
    [groups, category]
  );

  const groupPrinterName = GROUP_PRINTER_LABELS[normalizeGroupPrinter(selectedGroupObj?.printer)] || "Təyin edilməyib";

  const unitOptions = useMemo(() => {
    const opts = [{ value: "", label: "Təyin edilməyib" }, ...UNITS.map(u => ({ value: u, label: u }))];
    if (unit && !opts.some(o => o.value === unit)) {
      opts.push({ value: unit, label: unit });
    }
    return opts;
  }, [unit]);

  const warehouseOptions = useMemo(() => {
    const opts = [{ value: "", label: "Təyin edilməyib" }, ...WAREHOUSES.map(w => ({ value: w, label: w }))];
    if (warehouse && !opts.some(o => o.value === warehouse)) {
      opts.push({ value: warehouse, label: warehouse });
    }
    return opts;
  }, [warehouse]);

  const typeOptions = useMemo(
    () => PRODUCT_TYPES.map(t => ({ value: t, label: t })),
    []
  );

  const printerOptions = useMemo(
    () => [
      { value: "inherit", label: `Qrupdan — ${groupPrinterName}` },
      { value: "kitchen", label: PRODUCT_PRINTER_LABELS.kitchen },
      { value: "bar", label: PRODUCT_PRINTER_LABELS.bar },
      { value: "none", label: PRODUCT_PRINTER_LABELS.none }
    ],
    [groupPrinterName]
  );

  const recipeUnitOptions = useMemo(
    () => [{ value: "", label: "Təyin edilməyib" }, ...UNITS.map(u => ({ value: u, label: u }))],
    []
  );

  async function handleInlineCreateGroup({ name: groupName, printer: groupPrinter }) {
    const created = await request("/api/product-groups", {
      method: "POST",
      data: { name: groupName, printer: normalizeGroupPrinter(groupPrinter) }
    });
    if (created) {
      onGroupCreated?.(created);
      setInvalidField(prev => (prev === "group" ? "" : prev));
      setError("");
      return created.name;
    }
    return null;
  }

  async function handlePhotoSelected(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !canEdit) return;
    setPhotoError("");
    try {
      const encoded = await compressProductPhoto(file);
      photoTouchedRef.current = true;
      setPhoto(encoded);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "Şəkli emal etmək mümkün olmadı.");
    }
  }

  function handlePhotoRemove() {
    if (!canEdit || !photo) return;
    photoTouchedRef.current = true;
    setPhoto("");
    setPhotoError("");
  }

  function handleAddRecipeRow() {
    if (!canEdit || recipe.length >= 100) return;
    recipeTouchedRef.current = true;
    const nextIdx = recipe.length;
    setRecipe(prev => [...prev, { name: "", unit: "", brutto: "", netto: "" }]);
    requestAnimationFrame(() => {
      dialogRef.current?.querySelector(`[data-recipe-field="name"][data-index="${nextIdx}"]`)?.focus();
    });
  }

  function handleUpdateRecipeRow(index, field, val) {
    recipeTouchedRef.current = true;
    setRecipe(prev => prev.map((row, idx) => (idx === index ? { ...row, [field]: val } : row)));
    if (error) setError("");
    if (invalidField.startsWith("recipe-")) setInvalidField("");
  }

  function handleRemoveRecipeRow(index) {
    if (!canEdit) return;
    recipeTouchedRef.current = true;
    setRecipe(prev => prev.filter((_, idx) => idx !== index));
    if (error) setError("");
  }

  function showValidationError(message, fieldKey, focusEl) {
    setError(message);
    setInvalidField(fieldKey);
    focusEl?.focus?.();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canEdit || pendingRef.current) return;

    const cleanProductName = cleanName(name);
    if (!cleanProductName || cleanProductName.length > 140) {
      showValidationError("Məhsulun adını daxil edin (1–140 simvol).", "name", nameRef.current);
      return;
    }

    const cleanCategory = cleanName(category);
    if (!cleanCategory || cleanCategory.length > 100) {
      showValidationError("Qrup seçin.", "group", groupTriggerRef.current);
      return;
    }

    const parsedPrice = parsePriceInput(priceText);
    if (Number.isNaN(parsedPrice)) {
      showValidationError("Satış qiymətini düzgün daxil edin (məs. 3,50).", "price", priceRef.current);
      return;
    }

    const cleanArtikul = cleanName(artikul);
    if (cleanArtikul.length > 80) {
      showValidationError("Artikul maksimum 80 simvol ola bilər.", "artikul", dialogRef.current?.querySelector("#new-artikul"));
      return;
    }

    let finalRecipe = initialRecipe;
    if (productType === PRODUCT_TYPE_PRODUCTION) {
      const cleaned = [];
      for (let i = 0; i < recipe.length; i += 1) {
        const row = recipe[i];
        const rowName = cleanName(row.name);
        const rowUnit = cleanName(row.unit);
        const rawBrutto = String(row.brutto ?? "").trim();
        const rawNetto = String(row.netto ?? "").trim();
        if (!rowName && !rowUnit && !rawBrutto && !rawNetto) continue;
        if (!rowName || rowName.length > 100) {
          showValidationError(
            "Tərkib elementinin adını daxil edin.",
            `recipe-name-${i}`,
            dialogRef.current?.querySelector(`[data-recipe-field="name"][data-index="${i}"]`)
          );
          return;
        }
        const brutto = parseRecipeQty(rawBrutto);
        const netto = parseRecipeQty(rawNetto);
        if (brutto === null) {
          showValidationError(
            "Tərkibdə Brutto miqdarı düzgün deyil.",
            `recipe-brutto-${i}`,
            dialogRef.current?.querySelector(`[data-recipe-field="brutto"][data-index="${i}"]`)
          );
          return;
        }
        if (netto === null) {
          showValidationError(
            "Tərkibdə Netto miqdarı düzgün deyil.",
            `recipe-netto-${i}`,
            dialogRef.current?.querySelector(`[data-recipe-field="netto"][data-index="${i}"]`)
          );
          return;
        }
        cleaned.push({ name: rowName, unit: rowUnit, brutto, netto });
      }
      finalRecipe = cleaned;
    }

    let photoPayload;
    if (editing) {
      photoPayload = photoTouchedRef.current ? photo : null;
    } else {
      photoPayload = photo || "";
    }

    if (typeof photoPayload === "string" && photoPayload.length > 0) {
      if (photoPayload.length > PHOTO_MAX_CHARS || !PHOTO_REGEX.test(photoPayload)) {
        setError("Şəkil formatı və ya ölçüsü server limitinə uyğun deyil.");
        return;
      }
    }

    const payload = {
      name: cleanProductName,
      category: cleanCategory,
      price: parsedPrice,
      sendToKitchen,
      active,
      artikul: cleanArtikul,
      productType,
      unit: cleanName(unit),
      warehouse: cleanName(warehouse),
      printer: normalizePrinterValue(printer),
      photo: photoPayload,
      recipe: finalRecipe
    };

    pendingRef.current = true;
    setBusy(true);
    setError("");
    setInvalidField("");
    try {
      const saved = await request(
        editing ? `/api/products/${encodeURIComponent(product.id)}` : "/api/products",
        { method: editing ? "PUT" : "POST", data: payload }
      );
      onSaved(saved, editing);
    } catch (err) {
      setError(err.message);
    } finally {
      pendingRef.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      id="catalog-dialog"
      className="catalog-dialog product-card"
      aria-labelledby="catalog-dialog-title"
      onCancel={event => {
        if (event.target !== dialogRef.current) return;
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <form className="catalog-form product-card-form" onSubmit={handleSubmit} noValidate>
        <header className="catalog-modal-head">
          <h2 id="catalog-dialog-title">{editing ? "Məhsul kartı" : "Yeni məhsul"}</h2>
          <button
            className="catalog-btn secondary modal-close"
            type="button"
            aria-label="Bağla"
            disabled={busy}
            onClick={onClose}
          >
            <Icon name="close" className="tree-icon" />
          </button>
        </header>

        <div className="catalog-modal-body product-card-body">
          <div className="product-info-layout">
            <div className="product-fields">
              <h3 className="form-section-title">Əsas məlumatlar</h3>

              <label className="catalog-field" htmlFor="new-name">
                <span>
                  Məhsul adı<span className="required-mark" aria-hidden="true">*</span>
                </span>
                <input
                  ref={nameRef}
                  id="new-name"
                  name="name"
                  type="text"
                  maxLength={140}
                  autoComplete="off"
                  placeholder="Məhsulun adını daxil edin"
                  value={name}
                  readOnly={!canEdit}
                  disabled={busy}
                  aria-invalid={invalidField === "name" ? "true" : undefined}
                  onChange={event => {
                    setName(event.target.value);
                    if (invalidField === "name") setInvalidField("");
                    if (error) setError("");
                  }}
                />
              </label>

              <div className="compact-field-row short-fields">
                <label className="catalog-field" htmlFor="product-system-id">
                  <span>Sistem ID</span>
                  <input
                    id="product-system-id"
                    name="systemId"
                    type="text"
                    readOnly
                    tabIndex={-1}
                    value={editing && product?.serial ? formatSerial6(product.serial) : "Avtomatik"}
                  />
                </label>

                <label className="catalog-field" htmlFor="new-artikul">
                  <span>Artikul</span>
                  <input
                    id="new-artikul"
                    name="artikul"
                    type="text"
                    maxLength={80}
                    autoComplete="off"
                    placeholder="—"
                    value={artikul}
                    readOnly={!canEdit}
                    disabled={busy}
                    aria-invalid={invalidField === "artikul" ? "true" : undefined}
                    onChange={event => {
                      setArtikul(event.target.value);
                      if (invalidField === "artikul") setInvalidField("");
                      if (error) setError("");
                    }}
                  />
                </label>

                <div className="catalog-field">
                  <span id="product-unit-label">Ölçü vahidi</span>
                  <DesktopPicker
                    id="product-unit"
                    value={unit}
                    options={unitOptions}
                    title="Ölçü vahidi seçin"
                    placeholder="Təyin edilməyib"
                    ariaLabelledBy="product-unit-label product-unit-value"
                    disabled={!canEdit || busy}
                    minWidth={200}
                    onChange={val => setUnit(val)}
                  />
                </div>
              </div>

              <div className="compact-field-row classification-fields">
                <div className="catalog-field">
                  <span id="product-group-label">
                    Qrup<span className="required-mark" aria-hidden="true">*</span>
                  </span>
                  <DesktopPicker
                    id="product-group"
                    triggerRef={groupTriggerRef}
                    value={category}
                    options={groupOptions}
                    title="Qrup seçin"
                    placeholder="Qrup seçin"
                    ariaLabelledBy="product-group-label product-group-value"
                    ariaInvalid={invalidField === "group"}
                    disabled={!canEdit || busy}
                    searchable
                    allowFull
                    minWidth={276}
                    createLabel="Yeni qrup"
                    showPrinterOnCreate
                    onInlineCreate={canEdit ? handleInlineCreateGroup : null}
                    onChange={val => {
                      setCategory(val);
                      if (invalidField === "group") setInvalidField("");
                      if (error) setError("");
                    }}
                  />
                </div>

                <div className="catalog-field">
                  <span id="product-type-label">Məhsul növü</span>
                  <DesktopPicker
                    id="product-type"
                    value={productType}
                    options={typeOptions}
                    title="Məhsul növü seçin"
                    placeholder={PRODUCT_TYPE_READY}
                    ariaLabelledBy="product-type-label product-type-value"
                    disabled={!canEdit || busy}
                    minWidth={210}
                    onChange={val => setProductType(normalizeProductType(val))}
                  />
                </div>
              </div>

              <div className="compact-field-row business-fields">
                <label className="catalog-field" htmlFor="new-price">
                  <span>
                    Satış qiyməti · AZN<span className="required-mark" aria-hidden="true">*</span>
                  </span>
                  <input
                    ref={priceRef}
                    id="new-price"
                    name="price"
                    type="text"
                    maxLength={14}
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0,00"
                    value={priceText}
                    readOnly={!canEdit}
                    disabled={busy}
                    aria-invalid={invalidField === "price" ? "true" : undefined}
                    onChange={event => {
                      setPriceText(event.target.value);
                      if (invalidField === "price") setInvalidField("");
                      if (error) setError("");
                    }}
                  />
                </label>

                <div className="catalog-field">
                  <span id="product-warehouse-label">Anbar</span>
                  <DesktopPicker
                    id="product-warehouse"
                    value={warehouse}
                    options={warehouseOptions}
                    title="Anbar seçin"
                    placeholder="Təyin edilməyib"
                    ariaLabelledBy="product-warehouse-label product-warehouse-value"
                    disabled={!canEdit || busy}
                    minWidth={210}
                    onChange={val => setWarehouse(val)}
                  />
                </div>

                <div className="catalog-field">
                  <span id="product-printer-label">Çap printeri</span>
                  <DesktopPicker
                    id="product-printer"
                    value={printer}
                    options={printerOptions}
                    title="Çap printeri seçin"
                    placeholder={`Qrupdan — ${groupPrinterName}`}
                    ariaLabelledBy="product-printer-label product-printer-value"
                    disabled={!canEdit || busy}
                    minWidth={268}
                    onChange={val => setPrinter(normalizePrinterValue(val))}
                  />
                </div>
              </div>

              <div className="product-toggles-row">
                <label className="product-toggle">
                  <input
                    type="checkbox"
                    checked={sendToKitchen}
                    disabled={!canEdit || busy}
                    onChange={event => setSendToKitchen(event.target.checked)}
                  />
                  <span>Mətbəxə göndər</span>
                </label>
                <label className="product-toggle">
                  <input
                    type="checkbox"
                    checked={active}
                    disabled={!canEdit || busy}
                    onChange={event => setActive(event.target.checked)}
                  />
                  <span>Aktiv</span>
                </label>
                {!canEdit ? <span className="product-readonly-note">Yalnız baxış rejimi</span> : null}
              </div>
            </div>

            <section className="product-photo" aria-label="Məhsul şəkli">
              <h3>Şəkil</h3>
              <div className="photo-preview">
                {photo ? (
                  <img alt="Məhsul şəkli" src={photo} />
                ) : loadingDetails && product?.hasPhoto ? (
                  <div className="photo-empty">
                    <Icon name="image" className="tree-icon" />
                    <span>Şəkil yüklənir…</span>
                  </div>
                ) : (
                  <div className="photo-empty">
                    <Icon name="image" className="tree-icon" />
                    <strong>640 × 640 px</strong>
                    <span>Tövsiyə olunan ölçü</span>
                    <span>JPG / PNG / WebP</span>
                    <span>Maks. 250 KB</span>
                  </div>
                )}
              </div>
              <input
                ref={fileInputRef}
                id="photo-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={handlePhotoSelected}
              />
              <div className="photo-actions">
                <button
                  className="catalog-btn secondary"
                  type="button"
                  disabled={!canEdit || busy}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Icon name="image" className="tree-icon" />
                  <span>Şəkil seç</span>
                </button>
                <button
                  className="photo-remove"
                  type="button"
                  aria-label="Şəkli sil"
                  title="Şəkli sil"
                  disabled={!canEdit || busy || !photo}
                  onClick={handlePhotoRemove}
                >
                  <Icon name="trash" className="tree-icon" />
                </button>
              </div>
              {photoError ? (
                <p className="photo-error" role="alert">
                  {photoError}
                </p>
              ) : null}
            </section>
          </div>

          {productType === PRODUCT_TYPE_PRODUCTION ? (
            <section className="recipe-section" aria-label="Tərkib">
              <div className="recipe-heading">
                <h3>Tərkib</h3>
                {canEdit ? (
                  <button
                    className="catalog-btn secondary"
                    type="button"
                    disabled={busy || recipe.length >= 100}
                    onClick={handleAddRecipeRow}
                  >
                    <Icon name="plus" className="tree-icon" />
                    <span>Sətir əlavə et</span>
                  </button>
                ) : null}
              </div>
              <div className="recipe-table-scroll">
                <table className="recipe-table">
                  <thead>
                    <tr>
                      <th>Xammal / tərkib</th>
                      <th>Vahid</th>
                      <th>Brutto</th>
                      <th>Netto</th>
                      <th aria-label="Sil" />
                    </tr>
                  </thead>
                  <tbody>
                    {recipe.length ? (
                      recipe.map((row, idx) => (
                        <tr key={idx}>
                          <td>
                            <input
                              type="text"
                              maxLength={100}
                              data-recipe-field="name"
                              data-index={idx}
                              aria-label={`Xammal / tərkib ${idx + 1}`}
                              placeholder="Xammal / tərkib"
                              value={row.name}
                              readOnly={!canEdit}
                              disabled={busy}
                              aria-invalid={invalidField === `recipe-name-${idx}` ? "true" : undefined}
                              onChange={event => handleUpdateRecipeRow(idx, "name", event.target.value)}
                            />
                          </td>
                          <td>
                            <DesktopPicker
                              value={row.unit}
                              options={recipeUnitOptions}
                              title="Ölçü vahidi seçin"
                              placeholder="—"
                              displayLabel={row.unit || "—"}
                              triggerClassName="recipe-unit-trigger"
                              ariaLabel={`Vahid ${idx + 1}`}
                              disabled={!canEdit || busy}
                              minWidth={160}
                              onChange={val => handleUpdateRecipeRow(idx, "unit", val)}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              maxLength={12}
                              inputMode="decimal"
                              data-recipe-field="brutto"
                              data-index={idx}
                              aria-label={`Brutto ${idx + 1}`}
                              placeholder="—"
                              value={row.brutto}
                              readOnly={!canEdit}
                              disabled={busy}
                              aria-invalid={invalidField === `recipe-brutto-${idx}` ? "true" : undefined}
                              onChange={event => handleUpdateRecipeRow(idx, "brutto", event.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              maxLength={12}
                              inputMode="decimal"
                              data-recipe-field="netto"
                              data-index={idx}
                              aria-label={`Netto ${idx + 1}`}
                              placeholder="—"
                              value={row.netto}
                              readOnly={!canEdit}
                              disabled={busy}
                              aria-invalid={invalidField === `recipe-netto-${idx}` ? "true" : undefined}
                              onChange={event => handleUpdateRecipeRow(idx, "netto", event.target.value)}
                            />
                          </td>
                          <td>
                            {canEdit ? (
                              <button
                                className="recipe-remove"
                                type="button"
                                aria-label={`Tərkib sətrini sil ${idx + 1}`}
                                title="Sətri sil"
                                disabled={busy}
                                onClick={() => handleRemoveRecipeRow(idx)}
                              >
                                <Icon name="trash" className="tree-icon" />
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="recipe-empty">
                          Tərkib əlavə edilməyib
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}
        </div>

        {error ? (
          <p className="catalog-error" role="alert">
            {error}
          </p>
        ) : null}

        <footer className="catalog-modal-footer">
          <button className="catalog-btn secondary" type="button" disabled={busy} onClick={onClose}>
            {canEdit ? "İmtina" : "Bağla"}
          </button>
          {canEdit ? (
            <button className="catalog-btn primary" type="submit" disabled={busy}>
              <span>{busy ? "Saxlanılır…" : "Yadda saxla"}</span>
            </button>
          ) : null}
        </footer>
      </form>
    </dialog>
  );
}

/* ===========================
   2. QRUP KARTI
   =========================== */

function GroupCardModal({ group, onClose, onSaved }) {
  const editing = Boolean(group);
  const dialogRef = useRef(null);
  const nameRef = useRef(null);
  const pendingRef = useRef(false);

  const [name, setName] = useState(group?.name ?? "");
  const [printer, setPrinter] = useState(normalizeGroupPrinter(group?.printer));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const printerOptions = useMemo(
    () => [
      { value: "", label: "Təyin edilməyib" },
      { value: "kitchen", label: "Mətbəx" },
      { value: "bar", label: "Bar" }
    ],
    []
  );

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    el.showModal();
    requestAnimationFrame(() => nameRef.current?.focus({ preventScroll: true }));
    return () => {
      if (el.open) el.close();
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (pendingRef.current) return;
    const cleanGroupName = cleanName(name);
    if (!cleanGroupName || cleanGroupName.length > 100) {
      setError("Qrupun adını daxil edin (1–100 simvol).");
      nameRef.current?.focus();
      return;
    }

    pendingRef.current = true;
    setBusy(true);
    setError("");
    try {
      const saved = await request(
        editing ? `/api/product-groups/${encodeURIComponent(group.id)}` : "/api/product-groups",
        {
          method: editing ? "PUT" : "POST",
          data: { name: cleanGroupName, printer: normalizeGroupPrinter(printer) }
        }
      );
      onSaved(saved, editing);
    } catch (err) {
      setError(err.message);
    } finally {
      pendingRef.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      id="catalog-group-dialog"
      className="catalog-dialog group-card-dialog"
      aria-labelledby="group-dialog-title"
      onCancel={event => {
        if (event.target !== dialogRef.current) return;
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <form className="catalog-form" onSubmit={handleSubmit} noValidate>
        <header className="catalog-modal-head">
          <h2 id="group-dialog-title">{editing ? "Qrup kartı" : "Yeni qrup"}</h2>
          <button
            className="catalog-btn secondary modal-close"
            type="button"
            aria-label="Bağla"
            disabled={busy}
            onClick={onClose}
          >
            <Icon name="close" className="tree-icon" />
          </button>
        </header>

        <div className="catalog-modal-body">
          <label className="catalog-field" htmlFor="group-name-input">
            <span>
              Qrupun adı<span className="required-mark" aria-hidden="true">*</span>
            </span>
            <input
              ref={nameRef}
              id="group-name-input"
              name="name"
              type="text"
              maxLength={100}
              autoComplete="off"
              placeholder="Qrupun adını daxil edin"
              value={name}
              disabled={busy}
              aria-invalid={error ? "true" : undefined}
              onChange={event => {
                setName(event.target.value);
                if (error) setError("");
              }}
            />
          </label>

          <div className="catalog-field">
            <span id="group-printer-label">Sifariş çap printeri</span>
            <DesktopPicker
              id="group-printer"
              value={printer}
              options={printerOptions}
              title="Sifariş çap printeri"
              placeholder="Təyin edilməyib"
              ariaLabelledBy="group-printer-label group-printer-value"
              disabled={busy}
              minWidth={240}
              onChange={val => setPrinter(normalizeGroupPrinter(val))}
            />
          </div>

          {editing && (group.productCount ?? 0) > 0 ? (
            <p className="group-edit-note">
              Qrupun adı dəyişdirildikdə daxilindəki {group.productCount} məhsul avtomatik yenilənir.
            </p>
          ) : null}
        </div>

        {error ? (
          <p className="catalog-error" role="alert">
            {error}
          </p>
        ) : null}

        <footer className="catalog-modal-footer">
          <button className="catalog-btn secondary" type="button" disabled={busy} onClick={onClose}>
            İmtina
          </button>
          <button className="catalog-btn primary" type="submit" disabled={busy}>
            <span>{busy ? "Saxlanılır…" : "Yadda saxla"}</span>
          </button>
        </footer>
      </form>
    </dialog>
  );
}

/* ===========================
   3. SİLMƏ TƏSDİQ DİALOQU
   =========================== */

function CatalogDeleteModal({ target, onClose, onDeleted }) {
  const dialogRef = useRef(null);
  const cancelBtnRef = useRef(null);
  const pendingRef = useRef(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isGroup = target.kind === "group";

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    el.showModal();
    requestAnimationFrame(() => cancelBtnRef.current?.focus({ preventScroll: true }));
    return () => {
      if (el.open) el.close();
    };
  }, []);

  async function handleConfirm(event) {
    event.preventDefault();
    if (pendingRef.current) return;
    pendingRef.current = true;
    setBusy(true);
    setError("");
    try {
      const path = isGroup
        ? `/api/product-groups/${encodeURIComponent(target.item.id)}`
        : `/api/products/${encodeURIComponent(target.item.id)}`;
      await request(path, { method: "DELETE" });
      onDeleted(target);
    } catch (err) {
      setError(err.message);
      setBusy(false);
      pendingRef.current = false;
    }
  }

  return (
    <dialog
      ref={dialogRef}
      id="catalog-delete-dialog"
      className="catalog-dialog delete-confirm-dialog"
      aria-labelledby="delete-dialog-title"
      onCancel={event => {
        if (event.target !== dialogRef.current) return;
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <form className="catalog-form" onSubmit={handleConfirm} noValidate>
        <header className="catalog-modal-head">
          <h2 id="delete-dialog-title">{isGroup ? "Qrupu sil" : "Məhsulu sil"}</h2>
          <button
            className="catalog-btn secondary modal-close"
            type="button"
            aria-label="Bağla"
            disabled={busy}
            onClick={onClose}
          >
            <Icon name="close" className="tree-icon" />
          </button>
        </header>

        <div className="catalog-modal-body delete-body">
          <strong>{target.item.name}</strong>
          <p>
            {isGroup
              ? "Bu boş qrup kataloqdan silinəcək."
              : "Bu məhsul kataloqdan silinəcək. Sistem ID-si təkrar istifadə edilməyəcək."}
          </p>
        </div>

        {error ? (
          <p className="catalog-error" role="alert">
            {error}
          </p>
        ) : null}

        <footer className="catalog-modal-footer">
          <button ref={cancelBtnRef} className="catalog-btn secondary" type="button" disabled={busy} onClick={onClose}>
            İmtina
          </button>
          <button className="catalog-btn delete-confirm" type="submit" disabled={busy}>
            <Icon name="trash" className="tree-icon" />
            <span>{busy ? "Silinir…" : "Sil"}</span>
          </button>
        </footer>
      </form>
    </dialog>
  );
}

/* ===========================
   4. ƏSAS KATALOQ EKRANI
   =========================== */

export function CatalogView({ currentUser, route, catalogData, fallbackNav, onNavigateRoute }) {
  const { products, groups, loading, error, errorStatus, reload, setGroups } = catalogData;

  const activeTypeRoute = TYPE_ROUTES.find(item => item.route === route) ?? null;
  const activeTypeFilter = activeTypeRoute?.type ?? null;
  const allowedTypes = useMemo(() => getAllowedProductTypes(currentUser), [currentUser]);
  const canViewAny = hasAnyPermission(currentUser, PRODUCT_VIEW_PERMS);
  const canViewRoute = activeTypeRoute
    ? hasPermission(currentUser, "bo.products") || hasPermission(currentUser, activeTypeRoute.perm)
    : canViewAny;
  const canEdit = hasPermission(currentUser, "bo.products");

  const tableScrollRef = useRef(null);
  const searchInputRef = useRef(null);

  const [query, setQuery] = useState("");
  const [filterGroupKey, setFilterGroupKey] = useState("all");
  const [expandedKeys, setExpandedKeys] = useState(() => new Set());
  const [searchCollapsedKeys, setSearchCollapsedKeys] = useState(() => new Set());
  const [selected, setSelected] = useState(null); // { kind: "group", key } | { kind: "product", id } | null
  const [lastGroupName, setLastGroupName] = useState("");
  const [notice, setNotice] = useState("");
  const [reordering, setReordering] = useState(false);

  const [rowMenu, setRowMenu] = useState(null); // { kind, key, anchorEl, error }
  const [productModal, setProductModal] = useState(null); // { product: ProductDto | null }
  const [groupModal, setGroupModal] = useState(null); // { group: ProductGroupDto | null }
  const [deleteModal, setDeleteModal] = useState(null); // { kind: "group" | "product", item }

  // Combine /api/product-groups (ordered by sortOrder) + /api/catalog (preserving empty groups)
  const mergedGroups = useMemo(() => {
    const entries = [];
    const byKey = new Map();

    for (const g of groups) {
      const k = nameKey(g.name);
      if (byKey.has(k)) continue;
      const entry = {
        key: k,
        id: g.id,
        name: g.name,
        sortOrder: g.sortOrder,
        printer: normalizeGroupPrinter(g.printer),
        productCount: g.productCount ?? 0,
        isVirtual: false,
        allProducts: [],
        scopedProducts: []
      };
      byKey.set(k, entry);
      entries.push(entry);
    }

    for (const p of products) {
      const cat = cleanName(p.category) || "Qrupsuz";
      const k = nameKey(cat);
      let entry = byKey.get(k);
      if (!entry) {
        entry = {
          key: k,
          id: null,
          name: cat,
          sortOrder: Number.MAX_SAFE_INTEGER,
          printer: "",
          productCount: 0,
          isVirtual: true,
          allProducts: [],
          scopedProducts: []
        };
        byKey.set(k, entry);
        entries.push(entry);
      }
      entry.allProducts.push(p);
      const pType = normalizeProductType(p.productType);
      if (allowedTypes.has(pType) && (!activeTypeFilter || pType === activeTypeFilter)) {
        entry.scopedProducts.push(p);
      }
    }

    for (const entry of entries) {
      entry.totalActiveCount = Math.max(entry.allProducts.length, entry.productCount);
    }

    return entries;
  }, [groups, products, allowedTypes, activeTypeFilter]);

  const scopedGroups = useMemo(
    () =>
      mergedGroups.filter(
        entry => !activeTypeFilter || entry.scopedProducts.length > 0 || entry.allProducts.length === 0
      ),
    [mergedGroups, activeTypeFilter]
  );

  // Reset filterGroupKey if selected group no longer exists in scopedGroups
  useEffect(() => {
    if (filterGroupKey !== "all" && !scopedGroups.some(g => g.key === filterGroupKey)) {
      setFilterGroupKey("all");
    }
  }, [filterGroupKey, scopedGroups]);

  const searchKey = nameKey(query);
  const isSearching = Boolean(searchKey);
  const isFiltered = isSearching || filterGroupKey !== "all";

  const visibleGroups = useMemo(() => {
    return scopedGroups
      .filter(entry => filterGroupKey === "all" || entry.key === filterGroupKey)
      .map(entry => {
        if (!searchKey) {
          return { ...entry, visibleItems: entry.scopedProducts };
        }
        const groupMatches = nameKey(entry.name).includes(searchKey);
        const items = groupMatches
          ? entry.scopedProducts
          : entry.scopedProducts.filter(p => {
              const hay = `${p.name} ${formatSerial6(p.serial)} ${p.artikul ?? ""}`;
              return localText(hay).includes(searchKey);
            });
        return { ...entry, visibleItems: items, groupMatches };
      })
      .filter(entry => !searchKey || entry.groupMatches || entry.visibleItems.length > 0);
  }, [scopedGroups, filterGroupKey, searchKey]);

  const visibleProductCount = useMemo(
    () => visibleGroups.reduce((sum, g) => sum + g.visibleItems.length, 0),
    [visibleGroups]
  );

  const filterPickerOptions = useMemo(
    () => [
      { value: "all", label: "Bütün qruplar", icon: "grid" },
      ...scopedGroups.map(g => ({ value: g.key, label: g.name, icon: "folder" }))
    ],
    [scopedGroups]
  );

  const activeFilterGroupName = useMemo(
    () => scopedGroups.find(g => g.key === filterGroupKey)?.name ?? "",
    [scopedGroups, filterGroupKey]
  );

  // Selected entity resolution for status strip
  const selectedProductObj = useMemo(() => {
    if (selected?.kind !== "product") return null;
    for (const g of visibleGroups) {
      const found = g.visibleItems.find(p => p.id === selected.id);
      if (found) return found;
    }
    return null;
  }, [selected, visibleGroups]);

  const selectedGroupObj = useMemo(() => {
    if (selected?.kind !== "group") return null;
    return visibleGroups.find(g => g.key === selected.key) ?? null;
  }, [selected, visibleGroups]);

  const closeRowMenu = useCallback((restoreFocus = true) => {
    setRowMenu(prev => {
      if (restoreFocus && prev?.anchorEl?.isConnected) {
        requestAnimationFrame(() => prev.anchorEl.focus({ preventScroll: true }));
      }
      return null;
    });
  }, []);

  function isGroupOpen(groupKey) {
    return isSearching ? !searchCollapsedKeys.has(groupKey) : expandedKeys.has(groupKey);
  }

  function toggleGroup(groupKey, groupName) {
    setLastGroupName(groupName);
    if (isSearching) {
      setSearchCollapsedKeys(prev => {
        const next = new Set(prev);
        if (next.has(groupKey)) next.delete(groupKey);
        else next.add(groupKey);
        return next;
      });
    } else {
      setExpandedKeys(prev => {
        const next = new Set(prev);
        if (next.has(groupKey)) next.delete(groupKey);
        else next.add(groupKey);
        return next;
      });
    }
  }

  function handleSelectGroup(entry) {
    setSelected({ kind: "group", key: entry.key });
    setLastGroupName(entry.name);
  }

  function handleSelectProduct(product) {
    setSelected({ kind: "product", id: product.id });
    setLastGroupName(product.category);
  }

  function handleTableKeyDown(event) {
    const control = event.target.closest(".tree-row-control");
    if (!control) return;
    const groupKey = control.dataset.groupKey;
    const productId = control.dataset.productId;

    if (event.key === "Enter") {
      event.preventDefault();
      if (groupKey) {
        const entry = visibleGroups.find(g => g.key === groupKey);
        if (entry) {
          handleSelectGroup(entry);
          toggleGroup(entry.key, entry.name);
        }
      } else if (productId) {
        const product = products.find(p => p.id === productId);
        if (product) {
          handleSelectProduct(product);
          setProductModal({ product });
        }
      }
      return;
    }

    if (groupKey && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
      const open = isGroupOpen(groupKey);
      const entry = visibleGroups.find(g => g.key === groupKey);
      if (entry && ((event.key === "ArrowRight" && !open) || (event.key === "ArrowLeft" && open))) {
        event.preventDefault();
        toggleGroup(entry.key, entry.name);
      }
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const container = tableScrollRef.current;
      if (!container) return;
      const controls = [...container.querySelectorAll(".tree-row-control")].filter(el => el.getClientRects().length);
      const idx = controls.indexOf(control);
      const next = controls[idx + (event.key === "ArrowDown" ? 1 : -1)];
      if (!next) return;
      next.focus({ preventScroll: false });
      if (next.dataset.productId) {
        const prod = products.find(p => p.id === next.dataset.productId);
        if (prod) handleSelectProduct(prod);
      } else if (next.dataset.groupKey) {
        const grp = visibleGroups.find(g => g.key === next.dataset.groupKey);
        if (grp) handleSelectGroup(grp);
      }
    }
  }

  async function handleReorderGroup(entry, direction) {
    if (!canEdit || isFiltered || reordering || !entry.id) return;
    const pos = scopedGroups.findIndex(g => g.id === entry.id);
    const neighbor = scopedGroups[pos + (direction === "up" ? -1 : 1)];
    if (pos < 0 || !neighbor?.id) return;

    const orderedIds = groups.map(g => g.id);
    const fromIdx = orderedIds.indexOf(entry.id);
    const toIdx = orderedIds.indexOf(neighbor.id);
    if (fromIdx < 0 || toIdx < 0) return;

    const nextIds = [...orderedIds];
    [nextIds[fromIdx], nextIds[toIdx]] = [nextIds[toIdx], nextIds[fromIdx]];

    setReordering(true);
    try {
      const updatedGroups = await request("/api/product-groups/order", {
        method: "PUT",
        data: { ids: nextIds },
        expectArray: true
      });
      if (updatedGroups) {
        setGroups(updatedGroups);
      }
      closeRowMenu(false);
      requestAnimationFrame(() => {
        const trigger = tableScrollRef.current?.querySelector(
          `[data-menu-group-id="${entry.id}"]`
        );
        trigger?.focus({ preventScroll: true });
        trigger?.closest("tr")?.scrollIntoView({ block: "nearest" });
      });
    } catch (err) {
      setRowMenu(prev => (prev ? { ...prev, error: err.message || "Sıra saxlanmadı." } : null));
    } finally {
      setReordering(false);
    }
  }

  function openGroupMenu(entry, buttonEl) {
    if (!canEdit || entry.isVirtual) return;
    handleSelectGroup(entry);
    if (rowMenu && rowMenu.anchorEl === buttonEl) {
      closeRowMenu(true);
      return;
    }
    setRowMenu({ kind: "group", key: entry.key, id: entry.id, anchorEl: buttonEl, error: "" });
  }

  function openProductMenu(product, buttonEl) {
    handleSelectProduct(product);
    if (!canEdit) {
      setProductModal({ product });
      return;
    }
    if (rowMenu && rowMenu.anchorEl === buttonEl) {
      closeRowMenu(true);
      return;
    }
    setRowMenu({ kind: "product", key: product.id, id: product.id, anchorEl: buttonEl, error: "" });
  }

  // Build active RowActionMenu items
  const activeMenuConfig = useMemo(() => {
    if (!rowMenu) return null;
    if (rowMenu.kind === "group") {
      const entry = scopedGroups.find(g => g.key === rowMenu.key);
      if (!entry) return null;
      const idx = scopedGroups.findIndex(g => g.key === rowMenu.key);
      const isFirst = idx <= 0;
      const isLast = idx < 0 || idx >= scopedGroups.length - 1;
      const nonEmpty = entry.totalActiveCount > 0;
      const filterHint = "Sıralamaq üçün filtr və axtarışı təmizləyin.";

      return {
        label: `${entry.name} əməliyyatları`,
        items: [
          {
            id: "edit",
            label: "Redaktə",
            icon: "edit",
            onSelect: () => {
              closeRowMenu(false);
              setGroupModal({ group: entry });
            }
          },
          {
            id: "up",
            label: "Yuxarı",
            icon: "down",
            iconClassName: "tree-icon menu-icon-up",
            disabled: isFiltered || isFirst || reordering,
            title: isFiltered ? filterHint : isFirst ? "İlk qrup" : "",
            onSelect: () => handleReorderGroup(entry, "up")
          },
          {
            id: "down",
            label: "Aşağı",
            icon: "down",
            disabled: isFiltered || isLast || reordering,
            title: isFiltered ? filterHint : isLast ? "Son qrup" : "",
            onSelect: () => handleReorderGroup(entry, "down")
          },
          { id: "div-1", divider: true },
          {
            id: "delete",
            label: "Sil",
            icon: "trash",
            danger: true,
            disabled: nonEmpty,
            hint: nonEmpty ? "Boş deyil" : "",
            title: nonEmpty ? "Məhsulu olan qrupu silmək olmaz." : "",
            onSelect: () => {
              closeRowMenu(false);
              setDeleteModal({ kind: "group", item: entry });
            }
          }
        ]
      };
    }

    const product = products.find(p => p.id === rowMenu.id);
    if (!product) return null;
    return {
      label: `${product.name} əməliyyatları`,
      items: [
        {
          id: "edit",
          label: "Redaktə",
          icon: "edit",
          onSelect: () => {
            closeRowMenu(false);
            setProductModal({ product });
          }
        },
        { id: "div-1", divider: true },
        {
          id: "delete",
          label: "Sil",
          icon: "trash",
          danger: true,
          onSelect: () => {
            closeRowMenu(false);
            setDeleteModal({ kind: "product", item: product });
          }
        }
      ]
    };
  }, [rowMenu, scopedGroups, products, isFiltered, reordering, closeRowMenu]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!canViewRoute || errorStatus === 403) {
    return (
      <ForbiddenView
        message={
          errorStatus === 403
            ? error
            : "Məhsul kataloquna baxmaq üçün «Menyu və məhsullar» icazəsi tələb olunur."
        }
        roleName={currentUser?.roleName}
        fallbackRoute={fallbackNav?.route}
        fallbackLabel={fallbackNav?.label}
      />
    );
  }

  const defaultNewGroup = activeFilterGroupName || lastGroupName || groups[0]?.name || "";

  return (
    <section className="workspace products-page" aria-label={activeTypeFilter || "Menyu və məhsullar"}>
      <header className="products-toolbar">
        {canEdit ? (
          <>
            <button
              className="catalog-btn primary"
              type="button"
              onClick={() => {
                setNotice("");
                setProductModal({ product: null });
              }}
            >
              <Icon name="plus" className="tree-icon" />
              <span>Yeni məhsul</span>
            </button>
            <button
              className="catalog-btn secondary"
              type="button"
              onClick={() => {
                setNotice("");
                setGroupModal({ group: null });
              }}
            >
              <Icon name="folderPlus" className="tree-icon" />
              <span>Yeni qrup</span>
            </button>
          </>
        ) : null}

        <div className="catalog-search">
          <Icon name="search" className="tree-icon" />
          <input
            ref={searchInputRef}
            id="catalog-search"
            type="search"
            placeholder="Məhsul və ya qrup axtar"
            aria-label="Məhsul və ya qrup axtar"
            autoComplete="off"
            value={query}
            onChange={event => {
              setQuery(event.target.value);
              setSearchCollapsedKeys(new Set());
              if (tableScrollRef.current) tableScrollRef.current.scrollTop = 0;
            }}
          />
          {query ? (
            <button
              className="search-clear"
              type="button"
              aria-label="Axtarışı təmizlə"
              onClick={() => {
                setQuery("");
                setSearchCollapsedKeys(new Set());
                searchInputRef.current?.focus();
              }}
            >
              <Icon name="close" className="tree-icon" />
            </button>
          ) : null}
        </div>

        <DesktopPicker
          id="catalog-group-filter"
          value={filterGroupKey}
          options={filterPickerOptions}
          title="Qruplar üzrə filtr"
          triggerClassName="catalog-btn secondary filter-button"
          triggerTitle={
            filterGroupKey === "all" ? "Qrupları filtrlə" : `Filtr: ${activeFilterGroupName}`
          }
          ariaPressed={filterGroupKey !== "all"}
          ariaLabel="Qruplar üzrə filtr"
          searchable
          allowFull
          minWidth={268}
          triggerContent={
            <>
              <Icon name="filter" className="tree-icon" />
              <span>{filterGroupKey === "all" ? "Qrup" : "Qrup · 1"}</span>
            </>
          }
          onChange={val => {
            setFilterGroupKey(val);
            if (val !== "all") {
              setExpandedKeys(prev => new Set([...prev, val]));
            }
            if (tableScrollRef.current) tableScrollRef.current.scrollTop = 0;
          }}
        />

        <button
          className="catalog-btn secondary icon-btn"
          type="button"
          onClick={() => {
            setNotice("");
            reload();
          }}
          disabled={loading}
          title="Kataloqu yenilə"
          aria-label="Kataloqu yenilə"
        >
          <Icon name="refresh" className="tree-icon" />
        </button>

        <span className="products-count" aria-live="polite">
          {visibleGroups.length} qrup · {visibleProductCount} məhsul
        </span>
      </header>

      <Notice error={error} loading={loading && !products.length && !groups.length} notice={notice} />

      <div
        ref={tableScrollRef}
        className="products-table-scroll"
        role="region"
        tabIndex={0}
        aria-label="Qruplar və məhsullar siyahısı"
        onKeyDown={handleTableKeyDown}
      >
        <table className="products-table">
          <thead>
            <tr>
              <th scope="col" className="col-name">Məhsul / qrup adı</th>
              <th scope="col" className="tree-serial">Sistem ID</th>
              <th scope="col" className="tree-meta">Növ / Vahid</th>
              <th scope="col" className="tree-printer">Printer</th>
              <th scope="col" className="tree-status">Status</th>
              <th scope="col" className="tree-price">Qiymət (AZN)</th>
              <th scope="col" className="tree-card-cell">Kart</th>
            </tr>
          </thead>

          {visibleGroups.length ? (
            visibleGroups.map(entry => {
              const open = isGroupOpen(entry.key);
              const isSelectedGroup = selected?.kind === "group" && selected.key === entry.key;
              const groupPrinterText = entry.printer ? GROUP_PRINTER_LABELS[entry.printer] : "—";

              return (
                <tbody key={entry.key}>
                  <tr
                    className={`tree-group${open ? " open" : ""}${isSelectedGroup ? " selected-group" : ""}`}
                    data-group-key={entry.key}
                    onClick={() => handleSelectGroup(entry)}
                    onDoubleClick={event => {
                      if (event.target.closest(".tree-card-button, .tree-chevron-hit")) return;
                      handleSelectGroup(entry);
                      toggleGroup(entry.key, entry.name);
                    }}
                  >
                    <td className="col-name">
                      <button
                        className="tree-row-control group-control"
                        type="button"
                        data-group-key={entry.key}
                        aria-pressed={isSelectedGroup}
                        aria-expanded={open}
                        onClick={() => handleSelectGroup(entry)}
                      >
                        <span
                          className="tree-chevron-hit"
                          onClick={event => {
                            event.stopPropagation();
                            handleSelectGroup(entry);
                            toggleGroup(entry.key, entry.name);
                          }}
                        >
                          <Icon name="chevron" className="tree-icon tree-chevron" />
                        </span>
                        <Icon name={open ? "folderOpen" : "folder"} className="tree-icon tree-folder" />
                        <span className="tree-label" title={entry.name}>{entry.name}</span>
                        <span className="group-count">{entry.visibleItems.length} məhsul</span>
                      </button>
                    </td>
                    <td className="tree-serial" />
                    <td className="tree-meta" />
                    <td className="tree-printer group-printer-cell" title={entry.printer ? `Qrup printeri: ${groupPrinterText}` : ""}>
                      {entry.printer ? groupPrinterText : ""}
                    </td>
                    <td className="tree-status" />
                    <td className="tree-price group-price" />
                    <td className="tree-card-cell">
                      {canEdit && !entry.isVirtual ? (
                        <button
                          className="tree-card-button"
                          type="button"
                          data-menu-group-id={entry.id}
                          aria-label={`Qrup əməliyyatları: ${entry.name}`}
                          title={`Qrup əməliyyatları: ${entry.name}`}
                          aria-haspopup="menu"
                          aria-expanded={rowMenu?.kind === "group" && rowMenu.key === entry.key}
                          onClick={event => {
                            event.stopPropagation();
                            openGroupMenu(entry, event.currentTarget);
                          }}
                        >
                          <Icon name="more" className="tree-icon" />
                        </button>
                      ) : null}
                    </td>
                  </tr>

                  {open
                    ? entry.visibleItems.map(product => {
                        const isSelectedProduct = selected?.kind === "product" && selected.id === product.id;
                        const normalizedType = normalizeProductType(product.productType);
                        const metaText = product.unit ? `${normalizedType} · ${product.unit}` : normalizedType;
                        const effectivePrinter = resolveEffectivePrinterLabel(product.printer, entry.printer);

                        return (
                          <tr
                            key={product.id}
                            className={`tree-product${isSelectedProduct ? " selected" : ""}`}
                            data-product={product.id}
                            onClick={() => handleSelectProduct(product)}
                            onDoubleClick={event => {
                              if (event.target.closest(".tree-card-button")) return;
                              handleSelectProduct(product);
                              setProductModal({ product });
                            }}
                          >
                            <td className="col-name">
                              <button
                                className="tree-row-control product-control"
                                type="button"
                                data-product-id={product.id}
                                aria-pressed={isSelectedProduct}
                                aria-label={`${product.name}, məhsulu seç (Enter ilə kartı aç)`}
                                onClick={() => handleSelectProduct(product)}
                              >
                                <Icon name="item" className="tree-icon tree-item" />
                                <span className="tree-label" title={product.name}>{product.name}</span>
                              </button>
                            </td>
                            <td className="tree-serial">{formatSerial6(product.serial)}</td>
                            <td className="tree-meta" title={metaText}>{metaText}</td>
                            <td className="tree-printer" title={effectivePrinter.title}>{effectivePrinter.text}</td>
                            <td className="tree-status">
                              <span className={product.active ? "catalog-status-dot active" : "catalog-status-dot"}>
                                <i aria-hidden="true" />
                                {product.active ? "Aktiv" : "Passiv"}
                              </span>
                            </td>
                            <td className="tree-price">{formatCatalogAmount(product.price)}</td>
                            <td className="tree-card-cell">
                              <button
                                className="tree-card-button"
                                type="button"
                                aria-label={
                                  canEdit
                                    ? `Məhsul əməliyyatları: ${product.name}`
                                    : `${product.name} kartına bax`
                                }
                                title={
                                  canEdit
                                    ? `Məhsul əməliyyatları: ${product.name}`
                                    : `${product.name} kartına bax`
                                }
                                aria-haspopup={canEdit ? "menu" : "dialog"}
                                aria-expanded={
                                  canEdit
                                    ? rowMenu?.kind === "product" && rowMenu.id === product.id
                                    : undefined
                                }
                                onClick={event => {
                                  event.stopPropagation();
                                  openProductMenu(product, event.currentTarget);
                                }}
                              >
                                <Icon name="more" className="tree-icon" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    : null}
                </tbody>
              );
            })
          ) : (
            <tbody>
              <tr>
                <td className="tree-empty" colSpan={7}>
                  {error
                    ? "Siyahı əlçatan deyil."
                    : isFiltered
                      ? "Axtarışa uyğun nəticə yoxdur."
                      : "Kataloqda məhsul və ya qrup yoxdur."}
                </td>
              </tr>
            </tbody>
          )}
        </table>
      </div>

      <footer className="catalog-status">
        <div className="catalog-status-left">
          <span className="status-counts">
            {visibleGroups.length} qrup · {visibleProductCount} məhsul
          </span>
          <span className="status-divider" aria-hidden="true">·</span>
          <span className="selected-status" aria-live="polite">
            {selectedProductObj ? (
              <>
                Seçilib: <strong>{selectedProductObj.name}</strong> · {formatSerial6(selectedProductObj.serial)}
              </>
            ) : selectedGroupObj ? (
              <>
                Seçilib: <strong>{selectedGroupObj.name}</strong> · {selectedGroupObj.visibleItems.length} məhsul
              </>
            ) : (
              "Məhsul seçilməyib"
            )}
          </span>
        </div>
        <span className="keyboard-hints">
          <kbd>↑</kbd>
          <kbd>↓</kbd> Seç &nbsp; <kbd>Enter</kbd>{" "}
          <span className="enter-hint">{selectedGroupObj ? "Qrupu aç / bağla" : "Kartı aç"}</span>
        </span>
      </footer>

      {rowMenu && activeMenuConfig ? (
        <RowActionMenu
          anchorEl={rowMenu.anchorEl}
          label={activeMenuConfig.label}
          items={activeMenuConfig.items}
          error={rowMenu.error}
          onClose={closeRowMenu}
        />
      ) : null}

      {productModal ? (
        <ProductCardModal
          product={productModal.product}
          groups={groups}
          defaultGroupName={defaultNewGroup}
          defaultProductType={activeTypeFilter || PRODUCT_TYPE_READY}
          canEdit={canEdit}
          onGroupCreated={createdGroup => {
            setGroups(prev => [...prev, createdGroup]);
          }}
          onClose={() => setProductModal(null)}
          onSaved={(saved, wasEdit) => {
            setProductModal(null);
            const savedType = normalizeProductType(saved?.productType);
            if (activeTypeFilter && savedType !== activeTypeFilter) {
              onNavigateRoute?.("products");
            }
            const groupKey = nameKey(saved?.category);
            setQuery("");
            setSearchCollapsedKeys(new Set());
            if (filterGroupKey !== "all" && filterGroupKey !== groupKey) {
              setFilterGroupKey("all");
            }
            if (groupKey) {
              setExpandedKeys(prev => new Set([...prev, groupKey]));
              setLastGroupName(saved.category);
            }
            if (saved?.id) {
              setSelected({ kind: "product", id: saved.id });
            }
            setNotice(wasEdit ? "Məhsul yeniləndi." : "Yeni məhsul əlavə edildi.");
            reload();
          }}
        />
      ) : null}

      {groupModal && canEdit ? (
        <GroupCardModal
          group={groupModal.group}
          onClose={() => setGroupModal(null)}
          onSaved={(saved, wasEdit) => {
            setGroupModal(null);
            const savedKey = nameKey(saved?.name);
            setQuery("");
            setSearchCollapsedKeys(new Set());
            if (filterGroupKey !== "all" && filterGroupKey !== savedKey) {
              setFilterGroupKey("all");
            }
            if (savedKey) {
              setExpandedKeys(prev => new Set([...prev, savedKey]));
              setSelected({ kind: "group", key: savedKey });
              setLastGroupName(saved.name);
            }
            setNotice(wasEdit ? "Qrup yeniləndi." : "Yeni qrup əlavə edildi.");
            reload();
          }}
        />
      ) : null}

      {deleteModal && canEdit ? (
        <CatalogDeleteModal
          target={deleteModal}
          onClose={() => setDeleteModal(null)}
          onDeleted={removed => {
            setDeleteModal(null);
            if (removed.kind === "group") {
              const removedKey = removed.item.key;
              if (selected?.kind === "group" && selected.key === removedKey) setSelected(null);
              if (filterGroupKey === removedKey) setFilterGroupKey("all");
              setExpandedKeys(prev => {
                const next = new Set(prev);
                next.delete(removedKey);
                return next;
              });
              setNotice("Qrup silindi.");
            } else {
              if (selected?.kind === "product" && selected.id === removed.item.id) setSelected(null);
              setNotice("Məhsul silindi.");
            }
            reload();
          }}
        />
      ) : null}
    </section>
  );
}
