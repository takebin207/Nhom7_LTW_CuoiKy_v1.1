interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

const Pagination = ({ page, totalPages, onChange }: PaginationProps) => {
  if (totalPages <= 1) return null;

  // hien toi da 5 so trang quanh trang hien tai
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  const pages: number[] = [];
  for (let i = start; i <= end; i++) pages.push(i);

  const btn = 'min-w-9 rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40';

  return (
    <nav className="mt-4 flex flex-wrap items-center justify-center gap-1" aria-label="Phân trang">
      <button className={`${btn} border-slate-300 dark:border-slate-600`} disabled={page === 1} onClick={() => onChange(page - 1)}>
        &lsaquo;
      </button>
      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onChange(p)}
          className={`${btn} ${p === page ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 dark:border-slate-600'}`}
          aria-current={p === page ? 'page' : undefined}
        >
          {p}
        </button>
      ))}
      <button
        className={`${btn} border-slate-300 dark:border-slate-600`}
        disabled={page === totalPages}
        onClick={() => onChange(page + 1)}
      >
        &rsaquo;
      </button>
    </nav>
  );
};

export default Pagination;
