import { useState } from "react";
import "@fontsource/pixelify-sans/400.css";
import "@fontsource/pixelify-sans/600.css";
import logo from "../assets/logo-book.png";
import "../styles/header.css";

export function ClientHeader() {
    const [active, setActive] = useState("ask");

    return (
        <header className="client-header">
            <a className="brand" href="#ask" onClick={() => setActive("ask")}>
                <img src={logo} alt="" />
                <span>Guidely</span>
            </a>

            <nav aria-label="Main">
                <ul>
                    <li>
                        <a
                            className="header-btn"
                            href="#ask"
                            aria-current={active === "ask" ? "page" : undefined}
                            onClick={() => setActive("ask")}
                        >
                            Ask
                        </a>
                    </li>
                    <li>
                        <a
                            className="header-btn"
                            href="#docs"
                            aria-current={active === "documents" ? "page" : undefined}
                            onClick={() => setActive("documents")}
                        >
                            Documents
                        </a>
                    </li>
                </ul>
            </nav>
        </header>
    );
}