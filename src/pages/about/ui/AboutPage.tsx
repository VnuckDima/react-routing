import "./AboutPage.css";

export function AboutPage() {
  return (
    <section className="simple-page">
      <h1 className="page-title">About</h1>
      <p className="page-subtitle">
        This is a small catalog of Rick &amp; Morty characters built as a single-page application.
      </p>

      <h2>Author</h2>
      <p>
        <strong>Dmitry (VnukDima)</strong> — student of the RS School React course. The app lists
        characters from a public API, with search and pagination kept in the URL and a detail view
        beside the list.
      </p>

      <h2>Course</h2>
      <p>
        Built as part of the{" "}
        <a href="https://rs.school/courses/reactjs" target="_blank" rel="noreferrer">
          RS School React course
        </a>
        , the “Routing (SPA)” task.
      </p>
    </section>
  );
}
