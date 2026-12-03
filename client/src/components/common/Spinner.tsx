const Spinner = ({ text = 'Đang tải...' }: { text?: string }) => (
  <div className="flex items-center justify-center gap-3 py-10 text-slate-500">
    <span className="h-6 w-6 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
    {text}
  </div>
);

export default Spinner;
