import { AuthProvider } from './context/AuthContext';
import { CompareProvider } from './context/CompareContext';
import { AppRoutes } from './routes/AppRoutes';

function App() {
  return (
    <AuthProvider>
      <CompareProvider>
        <AppRoutes />
      </CompareProvider>
    </AuthProvider>
  );
}

export default App;
