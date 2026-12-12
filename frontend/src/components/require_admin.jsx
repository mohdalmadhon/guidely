import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { LOGGED_OUT_EVENT, checkSession } from "../api/auth";
import { PixelLock } from "./pixel_lock";
import "../styles/login.css";

export function RequireAdmin({ children }) {
  const location = useLocation();
  const [state, setState] = useState("checking");
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState("checking");
    checkSession()
      .then((ok) => {
        if (!cancelled) setState(ok ? "ok" : "out");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setState("down");
      });
    return () => {
      cancelled = true;
    };
  }, [tries]);

  useEffect(() => {
    const ended = () => setState("ended");
    window.addEventListener(LOGGED_OUT_EVENT, ended);
    return () => window.removeEventListener(LOGGED_OUT_EVENT, ended);
  }, []);

  const next = encodeURIComponent(`${location.pathname}${location.search}`);

  if (state === "out") return <Navigate to={`/login?next=${next}`} replace />;
  if (state === "ended") return <Navigate to={`/login?next=${next}&ended=1`} replace />;
  if (state === "ok") return children;

  return (
    <main className="admin-gate">
      <div className="admin-gate-inner">
        <PixelLock scale={4} />
        {state === "checking" ? (
          <p role="status">Checking your staff pass…</p>
        ) : (
          <>
            <p role="alert">{error}</p>
            <button type="button" onClick={() => setTries((count) => count + 1)}>
              Try again
            </button>
          </>
        )}
      </div>
    </main>
  );
}
