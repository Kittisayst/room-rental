interface Column<T> {
  title: string;
  render: (record: T) => React.ReactNode;
}

interface PrintableTableProps<T> {
  title: string;
  columns: Column<T>[];
  rows: T[];
}

export function PrintableTable<T>({ title, columns, rows }: PrintableTableProps<T>) {
  return (
    <div style={{ padding: 24, fontFamily: "'Noto Sans Lao', sans-serif" }}>
      <h2 style={{ marginBottom: 4 }}>{title}</h2>
      <p style={{ marginTop: 0, color: "#666", fontSize: 13 }}>
        ພິມເມື່ອ {new Date().toLocaleString("lo-LA")}
      </p>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.title}
                style={{ border: "1px solid #333", padding: "6px 8px", textAlign: "left", background: "#f0f0f0" }}
              >
                {col.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {columns.map((col) => (
                <td key={col.title} style={{ border: "1px solid #333", padding: "6px 8px" }}>
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
