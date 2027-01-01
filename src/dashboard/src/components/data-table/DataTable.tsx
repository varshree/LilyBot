import { Fragment, type CSSProperties, type ReactNode } from "react";

const GRID = "grid items-center gap-x-3 px-3 text-sm";

export type Column<T> = {
  key: string;
  width: string;
  header?: ReactNode;
  cell: (item: T) => ReactNode;
};

function TableHeader({
  className = "",
  style,
  children,
}: {
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div
      style={style}
      className={`${GRID} ${className} sticky top-0 z-10 h-11 border-y border-(--color-border) bg-(--color-bg) font-medium text-(--color-text-secondary)`}
    >
      {children}
    </div>
  );
}

export function DataTable<T>({
  columns,
  items,
  rowKey,
}: {
  columns: Column<T>[];
  items: T[];
  rowKey: (item: T) => string;
}) {
  const style = {
    gridTemplateColumns: columns.map((c) => c.width).join(" "),
  };

  return (
    <>
      <TableHeader style={style}>
        {columns.map((c) => (
          <Fragment key={c.key}>
            {typeof c.header === "object" && c.header ? (
              c.header
            ) : (
              <span>{c.header}</span>
            )}
          </Fragment>
        ))}
      </TableHeader>
      <ul>
        {items.map((item) => (
          <li key={rowKey(item)} className="border-b border-(--color-border)">
            <div
              style={style}
              className={`${GRID} py-2.5 transition-colors hover:bg-(--color-accent-light)/40`}
            >
              {columns.map((c) => (
                <div key={c.key} className="flex min-w-0 items-center">
                  {c.cell(item)}
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
