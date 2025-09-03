import React, { useMemo, useState } from "react";
import "./App.css";
import DataTable from "./components/DataTable";
import ThemeToggle from "./components/ThemeToggle";

// import JSON data
import usersData from "./data/users.json";
import permissions from "./data/permissions.json";
import roles from "./data/roles.json";
import hierarchy from "./data/hierarchy.json";

export default function App() {
  const [active, setActive] = useState("users");
  const [roleFilter, setRoleFilter] = useState("All"); // NEW

  const menus = [
    { key: "users", label: "Users" },
    { key: "permissions", label: "Permissions" },
    { key: "roles", label: "Roles" },
    { key: "hierarchy", label: "Hierarchy" },
  ];

  // Filter users by role (for Users page only)
  const usersFiltered = useMemo(() => {
    if (roleFilter === "All") return usersData;
    return usersData.filter((u) => u.role === roleFilter);
  }, [roleFilter]);

  // Simple analytics (computed from ALL users)
  const roleStats = useMemo(() => {
    return usersData.reduce((acc, u) => {
      acc[u.role] = (acc[u.role] || 0) + 1;
      return acc;
    }, {});
  }, []);

  const datasets = {
    users: {
      title: "Users",
      columns: [
        { header: "ID", accessor: "id" },
        { header: "Name", accessor: "name" },
        { header: "Email", accessor: "email" },
        {
          header: "Role",
          accessor: "role",
          render: (row, value) => <span className={`badge role-${value}`}>{value}</span>,
        },
      ],
      data: usersFiltered,
      // Extra control: Role filter
      extraControls: (
        <label className="toolbar-item">
          Role:
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option>All</option>
            <option>Admin</option>
            <option>Manager</option>
            <option>Editor</option>
            <option>Viewer</option>
          </select>
        </label>
      ),
    },

    permissions: {
      title: "Permissions",
      columns: [
        { header: "ID", accessor: "id" },
        { header: "Name", accessor: "name" },
        { header: "Description", accessor: "description" },
      ],
      data: permissions,
    },

    roles: {
      title: "Roles",
      columns: [
        { header: "ID", accessor: "id" },
        { header: "Role", accessor: "name" },
        { header: "Permissions Count", accessor: (r) => r.permissions.length },
      ],
      data: roles,
    },

    hierarchy: {
      title: "Hierarchy",
      columns: [
        { header: "ID", accessor: "id" },
        { header: "Name", accessor: "name" },
        { header: "Parent", accessor: "parent" },
      ],
      data: hierarchy,
    },
  };

  const section = datasets[active];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">React Admin Lite</div>
        <ThemeToggle />
        <nav>
          {menus.map((m) => (
            <button
              key={m.key}
              className={`nav-btn ${active === m.key ? "active" : ""}`}
              onClick={() => setActive(m.key)}
            >
              {m.label}
            </button>
          ))}
        </nav>
        <div className="hint">JSON • Sort • Filter • Pagination • Dark/Light</div>
      </aside>

      <main className="content">
        {/* Header now has tools on the right */}
        <header className="content-header">
          <h1>{section.title}</h1>
          {section.extraControls || null}
        </header>

        {/* Quick analytics when on Users */}
        {active === "users" && (
          <div className="stats-grid">
            <div className="card stat">
              <div className="label">Total Users</div>
              <div className="value">{usersData.length}</div>
            </div>
            <div className="card stat">
              <div className="label">Admins</div>
              <div className="value">{roleStats.Admin || 0}</div>
            </div>
            <div className="card stat">
              <div className="label">Managers</div>
              <div className="value">{roleStats.Manager || 0}</div>
            </div>
            <div className="card stat">
              <div className="label">Editors</div>
              <div className="value">{roleStats.Editor || 0}</div>
            </div>
          </div>
        )}

        <section className="card">
          <DataTable
            columns={section.columns}
            data={section.data}
            searchable
            pageSizeOptions={[5, 10, 20]}
            defaultPageSize={5}
          />
        </section>
      </main>
    </div>
  );
}
