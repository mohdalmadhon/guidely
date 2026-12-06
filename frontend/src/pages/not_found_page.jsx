import { Link, useLocation } from "react-router-dom";
import { LostLibraryScene } from "../components/lost_library_scene";
import "../styles/not_found.css";

export function NotFoundPage() {
  const location = useLocation();
  const looked = `${location.pathname}${location.search}`;

  return (
    <main className="nf-page">
      <LostLibraryScene>
        <div className="nf-copy">
          <h1>NOT FOUND</h1>
          <p>
            nothing here btw
          </p>
          
          <div className="nf-actions">
            <Link className="nf-btn" to="/client">Ask a question</Link>
            <Link className="nf-ghost" to="/admin">Browse documents</Link>
          </div>
        </div>
      </LostLibraryScene>
    </main>
  );
}
