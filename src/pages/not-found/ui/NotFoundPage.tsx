import { Link } from "react-router-dom";
import "./NotFoundPage.css";

export function NotFoundPage() {
  return (
    <section className="simple-page not-found">
      <p className="not-found__code">404</p>
      <h1 className="page-title">Page not found</h1>
      <p>
        The page you are looking for doesn&apos;t exist or may have been moved. Go{" "}
        <Link to="/characters?page=1">back to the character catalog</Link>.
      </p>
    </section>
  );
}
