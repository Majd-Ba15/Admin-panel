import React, { useEffect, useMemo, useState } from "react";

const toLowerSafe = (v) => (v ?? "").toString().toLowerCase();
const getColVal = (col, row) =>
  typeof col.accessor === "function" ? col.accessor(row) : row[col.accessor];

export default function DataTable({
  columns = [],
  data = [],
  searchable = true,
  pageSizeOptions = [5, 10, 20],
  defaultPageSize = 5,
}) {
  const [input, setInput] = useState(""); // for debounce
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState(null); // { index }
  const [sortDir, setSortDir] = useState("asc");
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [page, setPage] = useState(1);

  // Keyboard shortcut: "/" focuses the search box
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // if already typing in an input, do nothing
        const tag = document.activeElement?.tagName?.toLowerCase();
        if (tag === "input" || tag === "textarea") return;
        e.preventDefault();
        document.querySelector('input[placeholder="Search..."]')?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => setQuery(input), 250);
    return () => clearTimeout(t);
  }, [input]);

  // 1) Filter
  const filtered = useMemo(() => {
    if (!query) return data;
    const q = toLowerSafe(query);
    return data.filter((row) =>
      columns.some((col) => toLowerSafe(getColVal(col, row)).includes(q))
    );
  }, [data, columns, query]);

  // 2) Sort
  const sorted = useMemo(() => {
    if (!sortBy) return filtered;
    const col = columns[sortBy.index];
    const copy = [...filtered];
    copy.sort((a, b) => {
      const va = getColVal(col, a);
      const vb = getColVal(col, b);
      if (va == null && vb != null) return sortDir === "asc" ? -1 : 1;
      if (va != null && vb == null) return sortDir === "asc" ? 1 : -1;
      if (va == null && vb == null) return 0;
      const na = typeof va === "number" ? va : toLowerSafe(va);
      const nb = typeof vb === "number" ? vb : toLowerSafe(vb);
      if (na < nb) return sortDir === "asc" ? -1 : 1;
      if (na > nb) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return copy;
  }, [filtered, columns, sortBy, sortDir]);

  // 3) Pagination
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const pageRows = sorted.slice(start, start + pageSize);

  const onHeaderClick = (idx) => {
    if (sortBy && sortBy.index === idx) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortBy({ index: idx }); setSortDir("asc"); }
  };

  const reset = () => {
    setInput(""); setQuery("");
    setSortBy(null); setSortDir("asc");
    setPageSize(defaultPageSize); setPage(1);
  };

  const goto = (e) => {
    if (e.key === "Enter") {
      const n = Math.max(1, Math.min(totalPages, Number(e.target.value || 1)));
      setPage(n);
      e.target.value = "";
    }
  };

  return (
    <div className="table-wrap">
      <div className="table-controls">
        {searchable && (
          <input
            type="text"
            placeholder="Search..."
            value={input}
            onChange={(e) => { setInput(e.target.value); setPage(1); }}
          />
        )}
        <div className="controls-right">
          <label>
            Rows:
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </label>
          <button className="secondary" onClick={reset}>Reset</button>
        </div>
      </div>

      <div className="table-scroller">
        <table>
          <thead>
            <tr>
              {columns.map((col, i) => {
                const isSorted = sortBy && sortBy.index === i;
                return (
                  <th key={i} onClick={() => onHeaderClick(i)}>
                    <span>{col.header}</span>
                    <span className={`sort ${isSorted ? "active" : ""}`}>
                      {isSorted ? (sortDir === "asc" ? " ▲" : " ▼") : " ↕"}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 && (
              <tr><td colSpan={columns.length} className="empty">No data</td></tr>
            )}
            {pageRows.map((row, rIdx) => (
              <tr key={rIdx}>
                {columns.map((col, cIdx) => {
                  const value = getColVal(col, row);
                  const rendered = col.render ? col.render(row, value) : (value ?? "");
                  return <td key={cIdx}>{rendered}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <button onClick={() => setPage(1)} disabled={currentPage === 1}>⏮ First</button>
        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}>◀ Prev</button>

        <span className="page-info">
          Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
          <span className="sep">•</span>
          <span>{total} total</span>
        </span>

        <input className="goto" type="number" min="1" max={totalPages} placeholder="Go…" onKeyDown={goto} />

        <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>Next ▶</button>
        <button onClick={() => setPage(totalPages)} disabled={currentPage === totalPages}>Last ⏭</button>
      </div>
    </div>
  );
}
