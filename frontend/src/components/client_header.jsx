import "@fontsource/pixelify-sans/400.css";
import "@fontsource/pixelify-sans/600.css";
import { Link, NavLink } from "react-router-dom";
import logo from "../assets/logo-book.png";
import "../styles/header.css";

export function ClientHeader() {
    return (
        <header className="client-header">
            <Link className="brand" to="/client">
                <img src={logo} alt="" />
                <span>Guidely</span>
            </Link>

            <nav aria-label="Main">
                <ul>
                    <li>
                        <NavLink className="header-btn" to="/client">
                            Ask
                        </NavLink>
                    </li>
                    <li>
                        <NavLink className="header-btn" to="/documents">
                            Documents
                        </NavLink>
                    </li>
                   
                </ul>
            </nav>
        </header>
    );
}
