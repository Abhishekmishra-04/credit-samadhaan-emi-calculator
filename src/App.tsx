import { useState } from 'react';
import {
  LoanEmiCalculator,
  ThemeMode,
} from './components/LoanEmiCalculator';

export function App() {
  const [theme, setTheme] = useState<ThemeMode>('light');

  return (
    <main className="app-shell" data-theme={theme}>
      <LoanEmiCalculator
        defaultAmount={1_000_000}
        defaultRate={8.5}
        defaultTenure={20}
        defaultTheme={theme}
        onThemeChange={setTheme}
      />
    </main>
  );
}

export default App;
