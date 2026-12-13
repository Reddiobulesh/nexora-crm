import { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CustomerAuthProvider } from './context/CustomerAuthContext';
import { ToastProvider } from './context/ToastContext';
import { CrmProvider } from './context/CrmContext';
import { ThemeProvider } from './context/ThemeContext';
import AppRoutes from './routes/AppRoutes';
import ScrollToTopButton from './components/common/ScrollToTopButton';
import CommandPalette from './components/common/CommandPalette';
import CursorGlow from './components/common/CursorGlow';

function App() {
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const openHandler = () => setPaletteOpen(true);
    window.addEventListener('nexora:open-palette', openHandler);
    return () => window.removeEventListener('nexora:open-palette', openHandler);
  }, []);

  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <CustomerAuthProvider>
              <CrmProvider>
                <CursorGlow />
                <AppRoutes />
                <ScrollToTopButton />
                <CommandPalette
                  open={paletteOpen}
                  onClose={() => setPaletteOpen(false)}
                />
              </CrmProvider>
            </CustomerAuthProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
