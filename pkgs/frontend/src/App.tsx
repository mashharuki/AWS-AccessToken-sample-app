import { Navigate, Route, Routes } from "react-router-dom";
import { LoginForm } from "./components/LoginForm.tsx";
import { ProtectedPage } from "./components/ProtectedPage.tsx";
import { ProtectedRoute } from "./components/ProtectedRoute.tsx";
import { SignupForm } from "./components/SignupForm.tsx";
import { useAuth } from "./hooks/use-auth.ts";

/**
 * App コンポーネント
 * @returns
 */
function App() {
  // 認証情報を取得
  const { isAuthenticated, isLoading } = useAuth();
  const debugMode = import.meta.env.DEV;

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          fontSize: "18px",
          color: "#666",
        }}
      >
        読み込み中...
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          isAuthenticated ? <Navigate to="/protected" replace /> : <LoginForm />
        }
      />
      <Route
        path="/signup"
        element={
          isAuthenticated ? (
            <Navigate to="/protected" replace />
          ) : (
            <SignupForm />
          )
        }
      />
      <Route
        path="/protected"
        element={
          <ProtectedRoute>
            <ProtectedPage debugMode={debugMode} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/"
        element={
          isAuthenticated ? (
            <Navigate to="/protected" replace />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
    </Routes>
  );
}

export default App;
