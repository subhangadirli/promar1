import { useEffect, useMemo, useRef, useState } from "react";
import { request } from "./api";
import {
  ACCESS_MODES,
  ALL_PERMISSION_KEYS,
  BO_PERMISSION_KEYS,
  Dialog,
  ForbiddenView,
  Icon,
  Notice,
  PERMISSION_SECTIONS,
  POS_PERMISSION_KEYS,
  Search,
  activateTableRow,
  formatSerial,
  hasPermission,
  localText,
  useList
} from "./shared";

const DEFAULT_JOBS = [
  "Administrator",
  "Anbardar",
  "Aşpaz",
  "Aşpaz köməkçisi",
  "Barmen",
  "Baş aşpaz",
  "Kassir",
  "Menecer",
  "Ofisiant",
  "Qabyuyan",
  "Xadimə"
];

const DEFAULT_DEPARTMENTS = [
  "Anbar",
  "Bar",
  "İdarəetmə",
  "Kassa",
  "Mətbəx",
  "Təmizlik",
  "Zal"
];

function uniqueSorted(values) {
  const seen = new Map();
  for (const raw of values) {
    const clean = String(raw ?? "").trim();
    if (!clean) continue;
    const key = localText(clean);
    if (!seen.has(key)) seen.set(key, clean);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, "az-AZ"));
}

function StatusDot({ active, inactiveLabel = "Passiv", blocked = false }) {
  const cls = active ? "status-dot active" : blocked ? "status-dot blocked" : "status-dot";
  return (
    <span className={cls}>
      <i aria-hidden="true" />
      {active ? "Aktiv" : inactiveLabel}
    </span>
  );
}

function DeleteConfirmBar({ label, extraNote, busy, onCancel, onConfirm }) {
  return (
    <div className="delete-confirm-bar" role="alertdialog" aria-label="Silinmə təsdiqi">
      <div className="delete-confirm-text">
        <strong>«{label}» silinsin?</strong>
        <span>{extraNote || "Bu əməliyyat geri qaytarılmır."}</span>
      </div>
      <div className="delete-confirm-actions">
        <button type="button" onClick={onCancel} disabled={busy}>Ləğv et</button>
        <button type="button" className="btn-danger-solid" onClick={onConfirm} disabled={busy}>
          {busy ? "Silinir…" : "Bəli, sil"}
        </button>
      </div>
    </div>
  );
}

function TriCheckbox({ checked, indeterminate, onChange, disabled, ariaLabel }) {
  const inputRef = useRef(null);
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = Boolean(indeterminate);
    }
  }, [indeterminate]);

  return (
    <input
      ref={inputRef}
      type="checkbox"
      checked={checked}
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={ariaLabel}
      onChange={onChange}
      disabled={disabled}
    />
  );
}

/* ===========================
   1. İŞÇİLƏR (#employees)
   =========================== */

function EmployeeForm({ employee, jobOptions, departmentOptions, close, saved, deleted }) {
  const editing = Boolean(employee);
  const [active, setActive] = useState(employee?.active ?? true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending.current) return;

    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const job = String(form.get("job") ?? "").trim();
    const department = String(form.get("department") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();

    if (!name || name.length > 100) {
      setError("İşçinin ad və soyadını daxil edin (maksimum 100 simvol).");
      return;
    }
    if (!job || job.length > 80) {
      setError("Vəzifəni daxil edin (maksimum 80 simvol).");
      return;
    }
    if (department.length > 80) {
      setError("Şöbə adı maksimum 80 simvol ola bilər.");
      return;
    }
    if (phone.length > 40) {
      setError("Telefon nömrəsi maksimum 40 simvol ola bilər.");
      return;
    }

    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await request(
        editing ? `/api/employees/${encodeURIComponent(employee.id)}` : "/api/employees",
        {
          method: editing ? "PUT" : "POST",
          data: { name, job, department, phone, active }
        }
      );
      saved(result, editing);
    } catch (err) {
      setError(err.message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (pending.current || !editing) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await request(`/api/employees/${encodeURIComponent(employee.id)}`, { method: "DELETE" });
      deleted(employee);
    } catch (err) {
      setError(err.message);
      setConfirmDelete(false);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <Dialog
      title={editing ? "İşçi kartı" : "Yeni işçi"}
      close={close}
      busy={busy}
      className="dialog-personal"
    >
      <form onSubmit={handleSubmit} noValidate>
        <fieldset disabled={busy} className="form-fields">
          <label className="wide">
            <span>Ad, soyad <em className="req">*</em></span>
            <input
              name="name"
              defaultValue={employee?.name ?? ""}
              placeholder="Ad və soyadı daxil edin"
              maxLength={100}
              required
              autoFocus
            />
          </label>
          {editing ? (
            <label>
              <span>Sistem ID-si</span>
              <input value={formatSerial(employee.serial)} readOnly tabIndex={-1} className="readonly-input" />
            </label>
          ) : null}
          <label className={editing ? "" : "wide"}>
            <span>Vəzifə <em className="req">*</em></span>
            <input
              name="job"
              list="employee-job-list"
              defaultValue={employee?.job ?? ""}
              placeholder="Vəzifə seçin və ya yazın"
              maxLength={80}
              required
            />
            <datalist id="employee-job-list">
              {jobOptions.map(option => <option key={option} value={option} />)}
            </datalist>
          </label>
          <label>
            <span>Şöbə</span>
            <input
              name="department"
              list="employee-dept-list"
              defaultValue={employee?.department ?? ""}
              placeholder="Təyin edilməyib"
              maxLength={80}
            />
            <datalist id="employee-dept-list">
              {departmentOptions.map(option => <option key={option} value={option} />)}
            </datalist>
          </label>
          <label>
            <span>Telefon</span>
            <input
              name="phone"
              defaultValue={employee?.phone ?? ""}
              placeholder="+994 ..."
              maxLength={40}
            />
          </label>
          <div className="wide active-row">
            <label className="checkbox">
              <input
                type="checkbox"
                checked={active}
                onChange={event => setActive(event.target.checked)}
              />
              <span>Aktiv</span>
            </label>
            <span className="field-note">{active ? "Aktiv işçi" : "Passiv işçi"}</span>
          </div>
          <p className="wide form-footnote">
            Sistem giriş hesabı ayrıca Personal → İstifadəçilər bölməsində idarə olunur.
          </p>
        </fieldset>

        <Notice error={error} />

        {confirmDelete ? (
          <DeleteConfirmBar
            label={employee.name}
            extraNote="Əgər işçinin istifadəçi hesabı varsa, əvvəl hesab silinməlidir."
            busy={busy}
            onCancel={() => setConfirmDelete(false)}
            onConfirm={handleDelete}
          />
        ) : (
          <footer className="dialog-footer dialog-footer-split">
            {editing ? (
              <button
                type="button"
                className="btn-danger"
                onClick={() => { setError(""); setConfirmDelete(true); }}
                disabled={busy}
              >
                <Icon name="trash" /> Sil
              </button>
            ) : <span />}
            <div className="dialog-footer-right">
              <button type="button" onClick={close} disabled={busy}>İmtina</button>
              <button className="primary" type="submit" disabled={busy}>
                {busy ? "Saxlanılır…" : "Yadda saxla"}
              </button>
            </div>
          </footer>
        )}
      </form>
    </Dialog>
  );
}

export function EmployeesView({ currentUser, onSessionChange, fallbackNav }) {
  const allowed = hasPermission(currentUser, "bo.employees");
  const { items, loading, error, errorStatus, reload } = useList("/api/employees", allowed);
  const [query, setQuery] = useState("");
  const [jobFilter, setJobFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState("");
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState("");

  const jobs = useMemo(() => uniqueSorted(items.map(item => item.job)), [items]);
  const jobOptions = useMemo(() => uniqueSorted([...DEFAULT_JOBS, ...items.map(item => item.job)]), [items]);
  const departmentOptions = useMemo(
    () => uniqueSorted([...DEFAULT_DEPARTMENTS, ...items.map(item => item.department)]),
    [items]
  );

  const visible = useMemo(() => {
    const q = localText(query.trim());
    return items.filter(item => {
      if (jobFilter && localText(item.job) !== localText(jobFilter)) return false;
      if (statusFilter === "active" && !item.active) return false;
      if (statusFilter === "inactive" && item.active) return false;
      if (!q) return true;
      const hay = `${formatSerial(item.serial)} ${item.name} ${item.job} ${item.department} ${item.phone}`;
      return localText(hay).includes(q);
    });
  }, [items, query, jobFilter, statusFilter]);

  if (!allowed || errorStatus === 403) {
    return (
      <ForbiddenView
        message={errorStatus === 403 ? error : "İşçilər bölməsinə baxmaq və redaktə etmək üçün «Personal → İşçilər» icazəsi tələb olunur."}
        roleName={currentUser?.roleName}
        fallbackRoute={fallbackNav?.route}
        fallbackLabel={fallbackNav?.label}
      />
    );
  }

  const activeCount = visible.filter(item => item.active).length;
  const selectedEmployee = visible.find(item => item.id === selected) ?? null;
  const hasFilters = Boolean(query.trim() || jobFilter || statusFilter);

  return (
    <section className="workspace" aria-label="İşçilər">
      <div className="toolbar">
        <button className="primary" type="button" onClick={() => setForm({})}>
          <Icon name="plus" /> Yeni işçi
        </button>
        <Search value={query} onChange={setQuery} label="İşçi, vəzifə, şöbə və ya telefon axtar" />
        <label className="control-select">
          <span>Vəzifə</span>
          <select aria-label="Vəzifəyə görə süzgəc" value={jobFilter} onChange={event => setJobFilter(event.target.value)}>
            <option value="">Bütün vəzifələr</option>
            {jobs.map(job => <option key={job} value={job}>{job}</option>)}
          </select>
        </label>
        <label className="control-select">
          <span>Status</span>
          <select aria-label="Statusa görə süzgəc" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
            <option value="">Hamısı</option>
            <option value="active">Aktiv</option>
            <option value="inactive">Passiv</option>
          </select>
        </label>
        <button className="icon-btn" type="button" onClick={reload} disabled={loading} title="Siyahını yenilə" aria-label="İşçiləri yenilə">
          <Icon name="refresh" />
        </button>
        <span className="toolbar-count" aria-live="polite">
          {visible.length} işçi · {activeCount} aktiv
        </span>
      </div>

      <Notice error={error} loading={loading} notice={notice} />

      <div className="table-scroll">
        <table className="personal-table employees-table" aria-label="İşçilər siyahısı">
          <thead>
            <tr>
              <th className="col-id">ID</th>
              <th>Ad, soyad</th>
              <th>Vəzifə</th>
              <th>Şöbə</th>
              <th>Telefon</th>
              <th className="col-status">Status</th>
              <th className="card-column">Kart</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(employee => (
              <tr
                key={employee.id}
                tabIndex={0}
                data-key={employee.id}
                data-selected={selected === employee.id}
                aria-selected={selected === employee.id}
                onFocus={() => setSelected(employee.id)}
                onClick={() => setSelected(employee.id)}
                onDoubleClick={() => setForm({ employee })}
                onKeyDown={event => activateTableRow(event, () => setForm({ employee }))}
              >
                <td className="col-id">{formatSerial(employee.serial)}</td>
                <td>
                  <span className="person-cell">
                    <Icon name="person" className="person-icon" />
                    <span className="cell-ellipsis" title={employee.name}>{employee.name}</span>
                  </span>
                </td>
                <td title={employee.job}>{employee.job || "—"}</td>
                <td title={employee.department}>{employee.department || "—"}</td>
                <td className="col-phone" title={employee.phone}>{employee.phone || "—"}</td>
                <td className="col-status"><StatusDot active={employee.active} inactiveLabel="Passiv" /></td>
                <td className="card-column">
                  <button
                    type="button"
                    className="ellipsis"
                    aria-label={`${employee.name} kartını aç`}
                    onClick={event => {
                      event.stopPropagation();
                      setSelected(employee.id);
                      setForm({ employee });
                    }}
                  >
                    ···
                  </button>
                </td>
              </tr>
            ))}
            {!visible.length && !loading ? (
              <tr>
                <td colSpan="7" className="empty">
                  {error ? "Siyahı əlçatan deyil." : hasFilters ? "Süzgəcə uyğun işçi tapılmadı." : "İşçi əlavə edilməyib."}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <footer className="status-strip">
        <span className="selected-label">
          {selectedEmployee
            ? <>Seçilib: <strong>{selectedEmployee.name}</strong> · {formatSerial(selectedEmployee.serial)}</>
            : `${visible.length} işçi · ${activeCount} aktiv`}
        </span>
        <span className="keyboard-hints"><kbd>↑</kbd><kbd>↓</kbd> Seç · <kbd>Enter</kbd> Kartı aç</span>
      </footer>

      {form ? (
        <EmployeeForm
          employee={form.employee}
          jobOptions={jobOptions}
          departmentOptions={departmentOptions}
          close={() => setForm(null)}
          saved={(savedEmployee, wasEdit) => {
            setForm(null);
            if (savedEmployee?.id) setSelected(savedEmployee.id);
            setNotice(wasEdit ? "İşçi məlumatları yeniləndi." : "Yeni işçi əlavə edildi.");
            reload();
            if (savedEmployee?.id === currentUser?.employeeId) onSessionChange?.();
          }}
          deleted={removed => {
            setForm(null);
            if (selected === removed.id) setSelected("");
            setNotice("İşçi silindi.");
            reload();
          }}
        />
      ) : null}
    </section>
  );
}

/* ===========================
   2. İSTİFADƏÇİLƏR (#users)
   =========================== */

function CredentialBadges({ user }) {
  const badges = [];
  if (user.hasPassword) badges.push("Parol təyin edilib");
  if (user.hasPin) badges.push("PIN təyin edilib");
  if (!badges.length) return <span className="muted-cell">Təyin edilməyib</span>;
  return (
    <span className="cred-list">
      {badges.map(label => <span key={label} className="cred-chip">{label}</span>)}
    </span>
  );
}

function UserForm({ user, employees, roles, existingUsers, currentUserId, close, saved, deleted }) {
  const editing = Boolean(user);
  const [employeeId, setEmployeeId] = useState(user?.employeeId ?? "");
  const [roleId, setRoleId] = useState(user?.roleId ?? "");
  const [accessMode, setAccessMode] = useState(user?.accessMode ?? "pos");
  const [login, setLogin] = useState(user?.login ?? "");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [active, setActive] = useState(user?.active ?? true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  const allowsBackOffice = accessMode === "backoffice" || accessMode === "both";
  const allowsPos = accessMode === "pos" || accessMode === "both";
  const passwordRequired = allowsBackOffice && (!editing || !user.hasPassword);
  const pinRequired = allowsPos && (!editing || !user.hasPin);

  const linkedEmployeeIds = useMemo(
    () => new Set(existingUsers.filter(u => u.id !== user?.id).map(u => u.employeeId)),
    [existingUsers, user?.id]
  );

  const sortedEmployees = useMemo(
    () => [...employees].sort((a, b) => a.serial - b.serial),
    [employees]
  );
  const availableCount = sortedEmployees.filter(emp => !linkedEmployeeIds.has(emp.id)).length;
  const sortedRoles = useMemo(
    () => [...roles].sort((a, b) => a.name.localeCompare(b.name, "az-AZ")),
    [roles]
  );

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending.current) return;

    if (!employeeId) {
      setError("İşçi seçin.");
      return;
    }
    if (!roleId) {
      setError("Hüquq rolunu seçin.");
      return;
    }

    const trimmedLogin = login.trim();
    const trimmedPin = pin.trim();

    if (allowsBackOffice) {
      if (trimmedLogin.length < 2 || trimmedLogin.length > 60 || /\s/.test(trimmedLogin)) {
        setError("Giriş adı 2–60 simvol arasında və boşluqsuz olmalıdır.");
        return;
      }
      if (passwordRequired && !password) {
        setError("Back-office girişi üçün parol tələb olunur (ən azı 8 simvol).");
        return;
      }
      if (password && (password.length < 8 || password.length > 128)) {
        setError("Parol 8–128 simvol arasında olmalıdır.");
        return;
      }
    }

    if (allowsPos) {
      if (pinRequired && !trimmedPin) {
        setError("POS girişi üçün 4–8 rəqəmli PIN kod tələb olunur.");
        return;
      }
      if (trimmedPin && !/^\d{4,8}$/.test(trimmedPin)) {
        setError("PIN kod 4–8 rəqəmdən ibarət olmalıdır.");
        return;
      }
    }

    const payload = {
      employeeId,
      roleId,
      accessMode,
      login: allowsBackOffice ? trimmedLogin : null,
      password: allowsBackOffice && password ? password : null,
      pin: allowsPos && trimmedPin ? trimmedPin : null,
      active
    };

    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await request(
        editing ? `/api/users/${encodeURIComponent(user.id)}` : "/api/users",
        { method: editing ? "PUT" : "POST", data: payload }
      );
      saved(result, editing);
    } catch (err) {
      setError(err.message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (pending.current || !editing) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await request(`/api/users/${encodeURIComponent(user.id)}`, { method: "DELETE" });
      deleted(user);
    } catch (err) {
      setError(err.message);
      setConfirmDelete(false);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const isSelf = editing && user.id === currentUserId;

  return (
    <Dialog
      title={editing ? "İstifadəçi kartı" : "Yeni istifadəçi"}
      close={close}
      busy={busy}
      className="dialog-personal"
    >
      <form onSubmit={handleSubmit} noValidate>
        <fieldset disabled={busy} className="form-fields">
          <label className="wide">
            <span>İşçi <em className="req">*</em></span>
            <select
              value={employeeId}
              onChange={event => setEmployeeId(event.target.value)}
              required
              autoFocus
            >
              <option value="">İşçi seçin…</option>
              {sortedEmployees.map(emp => {
                const taken = linkedEmployeeIds.has(emp.id);
                const suffix = [
                  formatSerial(emp.serial),
                  emp.active ? "" : "Passiv",
                  taken ? "hesabı var" : ""
                ].filter(Boolean).join(" · ");
                return (
                  <option key={emp.id} value={emp.id} disabled={taken}>
                    {emp.name} ({suffix})
                  </option>
                );
              })}
            </select>
            {!editing && availableCount === 0 ? (
              <span className="field-hint warn">Hesabsız işçi yoxdur. Əvvəl İşçilər bölməsində yeni işçi yaradın.</span>
            ) : null}
          </label>

          {editing ? (
            <label>
              <span>Sistem ID-si</span>
              <input value={formatSerial(user.serial)} readOnly tabIndex={-1} className="readonly-input" />
            </label>
          ) : null}

          <label className={editing ? "" : ""}>
            <span>Giriş növü <em className="req">*</em></span>
            <select value={accessMode} onChange={event => setAccessMode(event.target.value)}>
              <option value="pos">{ACCESS_MODES.pos}</option>
              <option value="backoffice">{ACCESS_MODES.backoffice}</option>
              <option value="both">{ACCESS_MODES.both}</option>
            </select>
          </label>

          <label className={editing ? "wide" : ""}>
            <span>Hüquq rolu <em className="req">*</em></span>
            <select value={roleId} onChange={event => setRoleId(event.target.value)} required>
              <option value="">Hüquq rolu seçin…</option>
              {sortedRoles.map(role => (
                <option key={role.id} value={role.id}>{role.name}</option>
              ))}
            </select>
          </label>

          {allowsBackOffice ? (
            <>
              <label className={allowsPos ? "" : ""}>
                <span>Giriş adı <em className="req">*</em></span>
                <input
                  type="text"
                  value={login}
                  onChange={event => setLogin(event.target.value)}
                  maxLength={60}
                  placeholder="Boşluqsuz giriş adı"
                  autoComplete="off"
                  required
                />
              </label>
              <label>
                <span>
                  Parol {passwordRequired ? <em className="req">*</em> : null}
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  maxLength={128}
                  placeholder={passwordRequired ? "Ən azı 8 simvol" : "Dəyişməmək üçün boş buraxın"}
                  autoComplete="new-password"
                  required={passwordRequired}
                />
                {!passwordRequired ? (
                  <span className="field-hint">Boş buraxılarsa mövcud parol qorunur.</span>
                ) : null}
              </label>
            </>
          ) : null}

          {allowsPos ? (
            <label className={allowsBackOffice ? "wide" : "wide"}>
              <span>
                PIN kod {pinRequired ? <em className="req">*</em> : null}
              </span>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={event => setPin(event.target.value)}
                maxLength={8}
                placeholder={pinRequired ? "4–8 rəqəmli PIN kod" : "Dəyişməmək üçün boş buraxın"}
                autoComplete="new-password"
                required={pinRequired}
              />
              {!pinRequired ? (
                <span className="field-hint">Boş buraxılarsa mövcud PIN kod qorunur.</span>
              ) : null}
            </label>
          ) : null}

          <div className="wide active-row">
            <label className="checkbox">
              <input
                type="checkbox"
                checked={active}
                onChange={event => setActive(event.target.checked)}
              />
              <span>Aktiv</span>
            </label>
            <span className="field-note">{active ? "Aktiv hesab" : "Bloklanıb"}</span>
          </div>

          {editing ? (
            <p className="wide form-footnote">
              Parol dəyişdikdə, hesab bloklandıqda və ya Back-office girişi ləğv edildikdə aktiv sessiyalar avtomatik sonlandırılır.
            </p>
          ) : null}
        </fieldset>

        <Notice error={error} />

        {confirmDelete ? (
          <DeleteConfirmBar
            label={user.employeeName}
            extraNote={
              isSelf
                ? "Diqqət: hazırda daxil olduğunuz öz hesabınızı silirsiniz. Sessiyanız dərhal bitəcək."
                : "İstifadəçi hesabı və aktiv sessiyaları silinəcək, işçi qeydi saxlanılacaq."
            }
            busy={busy}
            onCancel={() => setConfirmDelete(false)}
            onConfirm={handleDelete}
          />
        ) : (
          <footer className="dialog-footer dialog-footer-split">
            {editing ? (
              <button
                type="button"
                className="btn-danger"
                onClick={() => { setError(""); setConfirmDelete(true); }}
                disabled={busy}
              >
                <Icon name="trash" /> Sil
              </button>
            ) : <span />}
            <div className="dialog-footer-right">
              <button type="button" onClick={close} disabled={busy}>İmtina</button>
              <button className="primary" type="submit" disabled={busy}>
                {busy ? "Saxlanılır…" : "Yadda saxla"}
              </button>
            </div>
          </footer>
        )}
      </form>
    </Dialog>
  );
}

export function UsersView({ currentUser, onSessionChange, fallbackNav }) {
  const allowed = hasPermission(currentUser, "bo.users");
  const usersList = useList("/api/users", allowed);
  const employeesList = useList("/api/employees", allowed);
  const rolesList = useList("/api/roles", allowed);

  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState("");
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState("");

  const loading = usersList.loading || employeesList.loading || rolesList.loading;
  const error = usersList.error || employeesList.error || rolesList.error;
  const isForbidden = !allowed || usersList.errorStatus === 403;

  const visible = useMemo(() => {
    const q = localText(query.trim());
    return usersList.items.filter(item => {
      if (roleFilter && item.roleId !== roleFilter) return false;
      if (statusFilter === "active" && !item.active) return false;
      if (statusFilter === "blocked" && item.active) return false;
      if (!q) return true;
      const modeLabel = ACCESS_MODES[item.accessMode] ?? item.accessMode;
      const hay = `${formatSerial(item.serial)} ${item.employeeName} ${item.login} ${item.roleName} ${modeLabel}`;
      return localText(hay).includes(q);
    });
  }, [usersList.items, query, roleFilter, statusFilter]);

  if (isForbidden) {
    return (
      <ForbiddenView
        message={usersList.errorStatus === 403 ? usersList.error : "İstifadəçilər bölməsinə baxmaq və redaktə etmək üçün «Personal → İstifadəçilər» icazəsi tələb olunur."}
        roleName={currentUser?.roleName}
        fallbackRoute={fallbackNav?.route}
        fallbackLabel={fallbackNav?.label}
      />
    );
  }

  function reloadAll() {
    usersList.reload();
    employeesList.reload();
    rolesList.reload();
  }

  const activeCount = visible.filter(item => item.active).length;
  const selectedUser = visible.find(item => item.id === selected) ?? null;
  const hasFilters = Boolean(query.trim() || roleFilter || statusFilter);

  return (
    <section className="workspace" aria-label="İstifadəçilər">
      <div className="toolbar">
        <button className="primary" type="button" onClick={() => setForm({})}>
          <Icon name="plus" /> Yeni istifadəçi
        </button>
        <Search value={query} onChange={setQuery} label="İşçi, giriş adı və ya rol axtar" />
        <label className="control-select">
          <span>Rol</span>
          <select aria-label="Rola görə süzgəc" value={roleFilter} onChange={event => setRoleFilter(event.target.value)}>
            <option value="">Bütün rollar</option>
            {rolesList.items.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
          </select>
        </label>
        <label className="control-select">
          <span>Status</span>
          <select aria-label="Statusa görə süzgəc" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
            <option value="">Hamısı</option>
            <option value="active">Aktiv</option>
            <option value="blocked">Bloklanıb</option>
          </select>
        </label>
        <button className="icon-btn" type="button" onClick={reloadAll} disabled={loading} title="Siyahını yenilə" aria-label="İstifadəçiləri yenilə">
          <Icon name="refresh" />
        </button>
        <span className="toolbar-count" aria-live="polite">
          {visible.length} istifadəçi · {activeCount} aktiv
        </span>
      </div>

      <Notice error={error} loading={loading} notice={notice} />

      <div className="table-scroll">
        <table className="personal-table users-table" aria-label="İstifadəçilər siyahısı">
          <thead>
            <tr>
              <th className="col-id">ID</th>
              <th>İşçi</th>
              <th>Giriş növü</th>
              <th>Giriş adı</th>
              <th>Hüquq rolu</th>
              <th>Giriş məlumatları</th>
              <th className="col-status">Status</th>
              <th className="card-column">Kart</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(account => (
              <tr
                key={account.id}
                tabIndex={0}
                data-key={account.id}
                data-selected={selected === account.id}
                aria-selected={selected === account.id}
                onFocus={() => setSelected(account.id)}
                onClick={() => setSelected(account.id)}
                onDoubleClick={() => setForm({ user: account })}
                onKeyDown={event => activateTableRow(event, () => setForm({ user: account }))}
              >
                <td className="col-id">{formatSerial(account.serial)}</td>
                <td>
                  <span className="person-cell">
                    <Icon name="person" className="person-icon" />
                    <span className="cell-ellipsis" title={account.employeeName}>{account.employeeName}</span>
                  </span>
                </td>
                <td>{ACCESS_MODES[account.accessMode] ?? account.accessMode}</td>
                <td className="muted-cell" title={account.login}>{account.login || "—"}</td>
                <td title={account.roleName}>{account.roleName}</td>
                <td><CredentialBadges user={account} /></td>
                <td className="col-status">
                  <StatusDot active={account.active} inactiveLabel="Bloklanıb" blocked />
                </td>
                <td className="card-column">
                  <button
                    type="button"
                    className="ellipsis"
                    aria-label={`${account.employeeName} hesab kartını aç`}
                    onClick={event => {
                      event.stopPropagation();
                      setSelected(account.id);
                      setForm({ user: account });
                    }}
                  >
                    ···
                  </button>
                </td>
              </tr>
            ))}
            {!visible.length && !loading ? (
              <tr>
                <td colSpan="8" className="empty">
                  {error ? "Siyahı əlçatan deyil." : hasFilters ? "Süzgəcə uyğun istifadəçi tapılmadı." : "İstifadəçi əlavə edilməyib."}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <footer className="status-strip">
        <span className="selected-label">
          {selectedUser
            ? <>Seçilib: <strong>{selectedUser.employeeName}</strong> · {formatSerial(selectedUser.serial)}</>
            : `${visible.length} istifadəçi · ${activeCount} aktiv`}
        </span>
        <span className="keyboard-hints"><kbd>↑</kbd><kbd>↓</kbd> Seç · <kbd>Enter</kbd> Kartı aç</span>
      </footer>

      {form ? (
        <UserForm
          user={form.user}
          employees={employeesList.items}
          roles={rolesList.items}
          existingUsers={usersList.items}
          currentUserId={currentUser?.userId}
          close={() => setForm(null)}
          saved={(savedUser, wasEdit) => {
            setForm(null);
            if (savedUser?.id) setSelected(savedUser.id);
            setNotice(wasEdit ? "İstifadəçi hesabı yeniləndi." : "Yeni istifadəçi hesabı yaradıldı.");
            reloadAll();
            if (savedUser?.id === currentUser?.userId) onSessionChange?.();
          }}
          deleted={removed => {
            setForm(null);
            if (selected === removed.id) setSelected("");
            setNotice("İstifadəçi hesabı silindi.");
            reloadAll();
            if (removed.id === currentUser?.userId) onSessionChange?.();
          }}
        />
      ) : null}
    </section>
  );
}

/* ===========================
   3. ROLLAR (#roles)
   =========================== */

function cancelPrivilegeSummary(permissions) {
  const set = new Set(permissions ?? []);
  const canCancel = set.has("pos.cancel_sent_item");
  const canApprove = set.has("pos.approve_cancel");
  if (canCancel && canApprove) return { label: "Ləğv + Təsdiq", tone: "both" };
  if (canApprove) return { label: "Menecer təsdiqi", tone: "approve" };
  if (canCancel) return { label: "Yalnız ləğv", tone: "cancel" };
  return { label: "Yoxdur", tone: "none" };
}

function RoleForm({ role, close, saved, deleted }) {
  const editing = Boolean(role);
  const [name, setName] = useState(role?.name ?? "");
  const [selectedSet, setSelectedSet] = useState(
    () => new Set((role?.permissions ?? []).filter(key => ALL_PERMISSION_KEYS.includes(key)))
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  function toggleKey(key) {
    setSelectedSet(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleKeys(keys) {
    setSelectedSet(prev => {
      const allSelected = keys.every(key => prev.has(key));
      const next = new Set(prev);
      for (const key of keys) {
        if (allSelected) next.delete(key);
        else next.add(key);
      }
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending.current) return;

    const cleanName = name.trim();
    if (!cleanName || cleanName.length > 80) {
      setError("Rolun adını daxil edin (maksimum 80 simvol).");
      return;
    }

    const permissions = ALL_PERMISSION_KEYS.filter(key => selectedSet.has(key));
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await request(
        editing ? `/api/roles/${encodeURIComponent(role.id)}` : "/api/roles",
        { method: editing ? "PUT" : "POST", data: { name: cleanName, permissions } }
      );
      saved(result, editing);
    } catch (err) {
      setError(err.message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (pending.current || !editing) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await request(`/api/roles/${encodeURIComponent(role.id)}`, { method: "DELETE" });
      deleted(role);
    } catch (err) {
      setError(err.message);
      setConfirmDelete(false);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <Dialog
      title={editing ? "Hüquq rolunu redaktə et" : "Yeni hüquq rolu"}
      close={close}
      busy={busy}
      className="dialog-role"
    >
      <form className="role-form" onSubmit={handleSubmit} noValidate>
        <fieldset disabled={busy} className="role-card-body">
          <label className="role-name-field">
            <span>Rolun adı <em className="req">*</em></span>
            <input
              type="text"
              value={name}
              onChange={event => setName(event.target.value)}
              placeholder="Rolun adını daxil edin"
              maxLength={80}
              required
              autoFocus
            />
          </label>

          <div className="role-permission-heading">
            <h3>Menyu və əməliyyat hüquqları</h3>
            <span className="role-selection-count" aria-live="polite">
              {selectedSet.size} / {ALL_PERMISSION_KEYS.length} seçilib
            </span>
          </div>

          <div className="role-permission-grid">
            {PERMISSION_SECTIONS.map(section => {
              const sectionKeys = section.groups.flatMap(g => g.items.map(([key]) => key));
              const sectionCount = sectionKeys.filter(key => selectedSet.has(key)).length;
              const sectionAll = sectionCount === sectionKeys.length && sectionKeys.length > 0;
              const sectionIndeterminate = sectionCount > 0 && sectionCount < sectionKeys.length;

              return (
                <section key={section.id} className="role-panel">
                  <label className="role-panel-head">
                    <TriCheckbox
                      checked={sectionAll}
                      indeterminate={sectionIndeterminate}
                      onChange={() => toggleKeys(sectionKeys)}
                      disabled={busy}
                      ariaLabel={`${section.label} — bütün hüquqlar`}
                    />
                    <span>{section.label}</span>
                    <small className="role-scope-count">{sectionCount} / {sectionKeys.length}</small>
                  </label>

                  {section.groups.map(group => {
                    const groupKeys = group.items.map(([key]) => key);
                    const groupCount = groupKeys.filter(key => selectedSet.has(key)).length;
                    const groupAll = groupCount === groupKeys.length && groupKeys.length > 0;
                    const groupIndeterminate = groupCount > 0 && groupCount < groupKeys.length;

                    return (
                      <section key={group.id} className="role-group">
                        <label className="role-group-head">
                          <TriCheckbox
                            checked={groupAll}
                            indeterminate={groupIndeterminate}
                            onChange={() => toggleKeys(groupKeys)}
                            disabled={busy}
                            ariaLabel={`${section.label} / ${group.label} — bütün hüquqlar`}
                          />
                          <span>{group.label}</span>
                          <small className="role-scope-count">{groupCount} / {groupKeys.length}</small>
                        </label>
                        <div className="role-leaves">
                          {group.items.map(([key, label]) => (
                            <label key={key} className="role-permission">
                              <input
                                type="checkbox"
                                checked={selectedSet.has(key)}
                                onChange={() => toggleKey(key)}
                                aria-label={`${section.label} / ${group.label} · ${label}`}
                              />
                              <span>{label}</span>
                            </label>
                          ))}
                        </div>
                      </section>
                    );
                  })}
                </section>
              );
            })}
          </div>
        </fieldset>

        <Notice error={error} />

        {confirmDelete ? (
          <DeleteConfirmBar
            label={role.name}
            extraNote="Bu rola bağlı istifadəçi hesabı varsa, əvvəl həmin hesabların rolunu dəyişin."
            busy={busy}
            onCancel={() => setConfirmDelete(false)}
            onConfirm={handleDelete}
          />
        ) : (
          <footer className="dialog-footer dialog-footer-split">
            {editing ? (
              <button
                type="button"
                className="btn-danger"
                onClick={() => { setError(""); setConfirmDelete(true); }}
                disabled={busy}
              >
                <Icon name="trash" /> Sil
              </button>
            ) : <span />}
            <div className="dialog-footer-right">
              <button type="button" onClick={close} disabled={busy}>İmtina</button>
              <button className="primary" type="submit" disabled={busy}>
                {busy ? "Saxlanılır…" : "Yadda saxla"}
              </button>
            </div>
          </footer>
        )}
      </form>
    </Dialog>
  );
}

export function RolesView({ currentUser, onSessionChange, fallbackNav }) {
  const allowed = hasPermission(currentUser, "bo.roles");
  const { items, loading, error, errorStatus, reload } = useList("/api/roles", allowed);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState("");

  const visible = useMemo(() => {
    const q = localText(query.trim());
    return items.filter(role => {
      if (!q) return true;
      const cancelInfo = cancelPrivilegeSummary(role.permissions).label;
      return localText(`${role.name} ${cancelInfo}`).includes(q);
    });
  }, [items, query]);

  if (!allowed || errorStatus === 403) {
    return (
      <ForbiddenView
        message={errorStatus === 403 ? error : "Hüquq rollarına baxmaq və redaktə etmək üçün «Personal → Rollar» icazəsi tələb olunur."}
        roleName={currentUser?.roleName}
        fallbackRoute={fallbackNav?.route}
        fallbackLabel={fallbackNav?.label}
      />
    );
  }

  const selectedRole = visible.find(item => item.id === selected) ?? null;

  return (
    <section className="workspace" aria-label="Rollar">
      <div className="toolbar">
        <button className="primary" type="button" onClick={() => setForm({})}>
          <Icon name="plus" /> Yeni hüquq rolu
        </button>
        <Search value={query} onChange={setQuery} label="Rol adı axtar" />
        <button className="icon-btn" type="button" onClick={reload} disabled={loading} title="Siyahını yenilə" aria-label="Rolları yenilə">
          <Icon name="refresh" />
        </button>
        <span className="toolbar-count" aria-live="polite">
          {visible.length} rol
        </span>
      </div>

      <Notice error={error} loading={loading} notice={notice} />

      <div className="table-scroll">
        <table className="personal-table roles-table" aria-label="Hüquq rolları siyahısı">
          <thead>
            <tr>
              <th>Rolun adı</th>
              <th className="col-perm-count">POS icazələri</th>
              <th className="col-perm-count">Back-office icazələri</th>
              <th>Ləğv səlahiyyəti</th>
              <th className="card-column">Kart</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(role => {
              const permSet = new Set(role.permissions ?? []);
              const posCount = POS_PERMISSION_KEYS.filter(key => permSet.has(key)).length;
              const boCount = BO_PERMISSION_KEYS.filter(key => permSet.has(key)).length;
              const cancelInfo = cancelPrivilegeSummary(role.permissions);

              return (
                <tr
                  key={role.id}
                  tabIndex={0}
                  data-key={role.id}
                  data-selected={selected === role.id}
                  aria-selected={selected === role.id}
                  onFocus={() => setSelected(role.id)}
                  onClick={() => setSelected(role.id)}
                  onDoubleClick={() => setForm({ role })}
                  onKeyDown={event => activateTableRow(event, () => setForm({ role }))}
                >
                  <td>
                    <span className="person-cell">
                      <Icon name="shield" className="person-icon" />
                      <span className="cell-ellipsis" title={role.name}>{role.name}</span>
                    </span>
                  </td>
                  <td className="col-perm-count">
                    <span className={posCount > 0 ? "perm-pill active" : "perm-pill"}>
                      {posCount} / {POS_PERMISSION_KEYS.length}
                    </span>
                  </td>
                  <td className="col-perm-count">
                    <span className={boCount > 0 ? "perm-pill active" : "perm-pill"}>
                      {boCount} / {BO_PERMISSION_KEYS.length}
                    </span>
                  </td>
                  <td>
                    <span className={`cancel-tag tone-${cancelInfo.tone}`}>{cancelInfo.label}</span>
                  </td>
                  <td className="card-column">
                    <button
                      type="button"
                      className="ellipsis"
                      aria-label={`${role.name} kartını aç`}
                      onClick={event => {
                        event.stopPropagation();
                        setSelected(role.id);
                        setForm({ role });
                      }}
                    >
                      ···
                    </button>
                  </td>
                </tr>
              );
            })}
            {!visible.length && !loading ? (
              <tr>
                <td colSpan="5" className="empty">
                  {error ? "Siyahı əlçatan deyil." : query.trim() ? "Axtarışa uyğun rol tapılmadı." : "Hüquq rolu əlavə edilməyib."}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <footer className="status-strip">
        <span className="selected-label">
          {selectedRole
            ? <>Seçilib: <strong>{selectedRole.name}</strong> · {(selectedRole.permissions ?? []).length} / {ALL_PERMISSION_KEYS.length} icazə</>
            : `${visible.length} hüquq rolu`}
        </span>
        <span className="keyboard-hints"><kbd>↑</kbd><kbd>↓</kbd> Seç · <kbd>Enter</kbd> Kartı aç</span>
      </footer>

      {form ? (
        <RoleForm
          role={form.role}
          close={() => setForm(null)}
          saved={(savedRole, wasEdit) => {
            setForm(null);
            if (savedRole?.id) setSelected(savedRole.id);
            setNotice(wasEdit ? "Hüquq rolu yeniləndi." : "Yeni hüquq rolu yaradıldı.");
            reload();
            if (savedRole?.id === currentUser?.roleId) onSessionChange?.();
          }}
          deleted={removed => {
            setForm(null);
            if (selected === removed.id) setSelected("");
            setNotice("Hüquq rolu silindi.");
            reload();
          }}
        />
      ) : null}
    </section>
  );
}
