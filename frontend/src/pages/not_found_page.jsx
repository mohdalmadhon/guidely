import { Link } from "react-router-dom";
import { LostLibraryScene } from "../components/lost_library_scene";
import "../styles/not_found.css";

export function NotFoundPage() {

  return (
    <main className="nf-page">
      <LostLibraryScene>
        <div className="nf-copy">
          <h1>404 PAGE NOT FOUND</h1>
          <div className="nf-actions">
            <Link className="nf-btn" to="/">Ask a question</Link>
            <Link className="nf-ghost" to="/admin">Browse documents</Link>
          </div>
        </div>
      </LostLibraryScene>
    </main>
  );
}
