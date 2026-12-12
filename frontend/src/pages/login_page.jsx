import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { checkSession, login } from "../api/auth";
import { PixelLock } from "../components/pixel_lock";
import wallImage from "../assets/library/login-wall.png";
import lanternImage from "../assets/library/body-assets/1x/lantern.png";
import ladderImage from "../assets/library/body-assets/1x/ladder.png";
import chestImage from "../assets/library/body-assets/1x/chest.png";
import potImage from "../assets/library/body-assets/1x/pot.png";
import candleImage from "../assets/library/body-assets/1x/candle.png";
import stackImage from "../assets/library/body-assets/1x/book-stack.png";
import openBookImage from "../assets/library/body-assets/1x/open-book.png";
import carpetImage from "../assets/library/body-assets/1x/carpet.png";
import "../styles/login.css";

const UNLOCK_MS = 900;
const LANTERNS = [7, 21, 79, 93];

function safeNext(value) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/admin";
}

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const next = safeNext(searchParams.get("next"));
  const ended = searchParams.has("ended");

  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState("idle");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const input = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    let cancelled = false;
    checkSession()
      .then((ok) => {
        if (ok && !cancelled) navigate(next, { replace: true });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      clearTimeout(timer.current);
    };
  }, [navigate, next]);

  const submit = async (event) => {
    event.preventDefault();
    if (!password || phase === "checking" || phase === "unlocking") return;
    setPhase("checking");
    setError("");
    try {
      await login(password);
      setPhase("unlocking");
      timer.current = setTimeout(() => navigate(next, { replace: true }), UNLOCK_MS);
    } catch (err) {
      setError(err.message);
      setPhase("error");
      setAttempt((count) => count + 1);
      setPassword("");
      setTimeout(() => input.current?.focus(), 0);
    }
  };

  const busy = phase === "checking" || phase === "unlocking";

  return (
    <main className={`login-page is-${phase}`} style={{ "--login-wall": `url(${wallImage})` }}>
      <div className="login-scene" aria-hidden="true">
        <div className="login-beam" />
        {LANTERNS.map((x) => (
          <div key={x} className="login-lantern" style={{ left: `${x}%` }}>
            <span className="login-chain" />
            <img src={lanternImage} alt="" />
          </div>
        ))}
        <img className="login-ladder" src={ladderImage} alt="" />
        <div className="login-floor">
          <div className="login-carpet" style={{ backgroundImage: `url(${carpetImage})` }} />
        </div>
        <div className="login-props is-left">
          <img src={stackImage} alt="" />
          <img src={stackImage} alt="" className="is-stacked" />
          <img src={openBookImage} alt="" />
        </div>
        <div className="login-props is-right">
          <img src={potImage} alt="" />
          <div className="login-chest">
            <img src={candleImage} alt="" className="login-candle" />
            <img src={chestImage} alt="" />
          </div>
          <img src={stackImage} alt="" />
        </div>
      </div>

      <section className="login-card" key={attempt} aria-labelledby="login-title">
        <div className="login-lock">
          <PixelLock open={phase === "unlocking"} />
        </div>

        <h1 id="login-title">{phase === "unlocking" ? "Welcome back" : "ADMIN"}</h1>
        <p className="login-lead">
          {phase === "unlocking"
            ? "The shelves are open. Taking you in…"
            : ""}
        </p>

        {ended && phase === "idle" && !error && (
          <p className="login-note" role="status">
            Your admin session ended. Log in again to keep working.
          </p>
        )}

        <form className="login-form" onSubmit={submit}>
          <label htmlFor="login-password">Admin password</label>
          <div className="login-field">
            <input
              ref={input}
              id="login-password"
              type={visible ? "text" : "password"}
              autoComplete="current-password"
              autoFocus
              value={password}
              disabled={busy}
              aria-invalid={phase === "error"}
              aria-describedby={error ? "login-error" : undefined}
              onChange={(event) => {
                setPassword(event.target.value);
                if (phase === "error") setPhase("idle");
              }}
            />
            <button
              type="button"
              className="login-peek"
              onClick={() => setVisible((value) => !value)}
              aria-pressed={visible}
              disabled={busy}
            >
              {visible ? "Hide" : "Show"}
            </button>
          </div>

          {error && (
            <p id="login-error" className="login-error" role="alert">
              {error}
            </p>
          )}

          <button className="login-btn" type="submit" disabled={busy || !password}>
            {phase === "checking" ? "Checking…" : phase === "unlocking" ? "Unlocked" : "Unlock"}
          </button>
        </form>

        <Link className="login-back" to="/client">
          Back to the library
        </Link>
      </section>
    </main>
  );
}
