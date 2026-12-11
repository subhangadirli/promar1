import { useRef, useState } from "react";
import { request, setAuthToken } from "./api";
import { Icon } from "./shared";

function AuthShell({ title, subtitle, wide = false, children }) {
  return (
    <div className="auth-screen">
      <div className={wide ? "auth-card auth-card-wide" : "auth-card"}>
        <header className="auth-head">
          <img className="auth-logo" src="/promar-on.png" alt="PROMAR" />
          <h1>{title}</h1>
          {subtitle ? <p className="auth-subtitle">{subtitle}</p> : null}
        </header>
        {children}
      </div>
    </div>
  );
}

export function AuthBootView({ error, onRetry }) {
  return (
    <AuthShell
      title="Back-office"
      subtitle={error ? "Servislə əlaqə yaradıla bilmədi." : "Sessiya və servis vəziyyəti yoxlanılır…"}
    >
      <div className="auth-body">
        {error ? (
          <>
            <div className="auth-alert error" role="alert">{error}</div>
            <button type="button" className="primary auth-submit" onClick={onRetry}>
              <Icon name="refresh" /> Yenidən yoxla
            </button>
          </>
        ) : (
          <div className="auth-loading" role="status">Yüklənir…</div>
        )}
      </div>
    </AuthShell>
  );
}

export function LoginView({ sessionNotice, onAuthenticated }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending.current) return;

    const form = new FormData(event.currentTarget);
    const login = String(form.get("login") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (!login || !password) {
      setError("Giriş adı və parolu daxil edin.");
      return;
    }

    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const session = await request("/api/auth/login", {
        method: "POST",
        data: { login, password },
        suppressUnauthorized: true
      });
      if (session?.token) setAuthToken(session.token);
      onAuthenticated(session);
    } catch (err) {
      setError(err.message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Back-office girişi"
      subtitle="İş mühitinə daxil olmaq üçün hesab məlumatlarınızı yazın."
    >
      <form className="auth-body" onSubmit={handleSubmit} noValidate>
        {sessionNotice && !error ? (
          <div className="auth-alert info" role="status">{sessionNotice}</div>
        ) : null}
        {error ? <div className="auth-alert error" role="alert">{error}</div> : null}

        <fieldset className="auth-fields" disabled={busy}>
          <label>
            <span>Giriş adı</span>
            <input
              name="login"
              type="text"
              autoComplete="username"
              maxLength={60}
              placeholder="Giriş adınız"
              autoFocus
              required
            />
          </label>
          <label>
            <span>Parol</span>
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={128}
              placeholder="Parolunuz"
              required
            />
          </label>
        </fieldset>

        <button className="primary auth-submit" type="submit" disabled={busy}>
          {busy ? "Yoxlanılır…" : "Daxil ol"}
        </button>
      </form>
    </AuthShell>
  );
}

export function SetupView({ onAuthenticated, onAlreadySetup }) {
  const [error, setError] = useState("");
  const [alreadyExists, setAlreadyExists] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending.current) return;

    const form = new FormData(event.currentTarget);
    const employeeName = String(form.get("employeeName") ?? "").trim();
    const login = String(form.get("login") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const pin = String(form.get("pin") ?? "").trim();
    const serviceKey = String(form.get("serviceKey") ?? "").trim();

    if (!employeeName || employeeName.length > 100) {
      setError("Administratorun ad və soyadını daxil edin (maksimum 100 simvol).");
      return;
    }
    if (login.length < 2 || login.length > 60 || /\s/.test(login)) {
      setError("Giriş adı 2–60 simvol arasında və boşluqsuz olmalıdır.");
      return;
    }
    if (password.length < 8 || password.length > 128) {
      setError("Parol 8–128 simvol arasında olmalıdır.");
      return;
    }
    if (pin && !/^\d{4,8}$/.test(pin)) {
      setError("PIN kod 4–8 rəqəmdən ibarət olmalıdır.");
      return;
    }

    pending.current = true;
    setBusy(true);
    setError("");
    setAlreadyExists(false);
    try {
      const payload = { employeeName, login, password };
      if (pin) payload.pin = pin;

      const session = await request("/api/auth/setup", {
        method: "POST",
        data: payload,
        key: serviceKey || undefined,
        suppressUnauthorized: true
      });
      if (session?.token) setAuthToken(session.token);
      onAuthenticated(session);
    } catch (err) {
      setError(err.message);
      if (err.status === 409) setAlreadyExists(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="İlkin administrator quraşdırması"
      subtitle="Sistemdə hələ Back-office istifadəçisi yoxdur. İlk administrator hesabını yaradın."
      wide
    >
      <form className="auth-body" onSubmit={handleSubmit} noValidate>
        {error ? <div className="auth-alert error" role="alert">{error}</div> : null}

        <fieldset className="auth-fields auth-fields-grid" disabled={busy}>
          <label className="wide">
            <span>Ad, soyad <em className="req">*</em></span>
            <input
              name="employeeName"
              type="text"
              maxLength={100}
              placeholder="Məs: Orxan Əliyev"
              autoComplete="name"
              autoFocus
              required
            />
          </label>
          <label>
            <span>Giriş adı <em className="req">*</em></span>
            <input
              name="login"
              type="text"
              minLength={2}
              maxLength={60}
              placeholder="Məs: admin"
              autoComplete="username"
              required
            />
          </label>
          <label>
            <span>Parol <em className="req">*</em></span>
            <input
              name="password"
              type="password"
              minLength={8}
              maxLength={128}
              placeholder="Ən azı 8 simvol"
              autoComplete="new-password"
              required
            />
          </label>
          <label>
            <span>PIN kod <small className="field-opt">(opsional)</small></span>
            <input
              name="pin"
              type="password"
              inputMode="numeric"
              maxLength={8}
              placeholder="4–8 rəqəm (POS üçün)"
              autoComplete="off"
            />
          </label>
          <label>
            <span>Servis açarı <small className="field-opt">(tələb olunarsa)</small></span>
            <input
              name="serviceKey"
              type="password"
              maxLength={256}
              placeholder="İstehsalat server açarı"
              autoComplete="off"
            />
          </label>
        </fieldset>

        <p className="auth-hint">
          Yaradılan hesab bütün POS və Back-office hüquqlarına sahib Administrator rolu ilə daxil olacaq.
        </p>

        <div className="auth-actions">
          <button className="primary auth-submit" type="submit" disabled={busy}>
            {busy ? "Yaradılır…" : "Administratoru yarat və daxil ol"}
          </button>
          {alreadyExists ? (
            <button type="button" className="auth-secondary-btn" onClick={onAlreadySetup} disabled={busy}>
              Giriş ekranına keç
            </button>
          ) : null}
        </div>
      </form>
    </AuthShell>
  );
}
