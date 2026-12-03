import useTheme from '../../hooks/useTheme';

const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="rounded-lg px-2 py-1 text-lg hover:bg-slate-100 dark:hover:bg-slate-700"
      title={theme === 'dark' ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
      aria-label="Đổi giao diện sáng/tối"
    >
      {theme === 'dark' ? '☀' : '☾'}
    </button>
  );
};

export default ThemeToggle;
