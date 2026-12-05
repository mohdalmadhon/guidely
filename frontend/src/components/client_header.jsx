import "@fontsource/pixelify-sans/400.css";
import "@fontsource/pixelify-sans/600.css";
import logo from "../assets/logo-book.png";
import "../styles/header.css";

export function ClientHeader({ page = "ask" }) {
    return (
        <header className="client-header">
            <a className="brand" href="#ask">
                <img src={logo} alt="" />
                <span>Guidely</span>
            </a>

            <nav aria-label="Main">
                <ul>
                    <li>
                        <a
                            className="header-btn"
                            href="#ask"
                            aria-current={page === "ask" ? "page" : undefined}
                        >
                            Ask
                        </a>
                    </li>
                    <li>
                        <a
                            className="header-btn"
                            href="#admin"
                            aria-current={page === "admin" ? "page" : undefined}
                        >
                            Documents
                        </a>
                    </li>
                </ul>
            </nav>
        </header>
    );
}
