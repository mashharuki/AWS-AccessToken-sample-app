import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.tsx";
import { resolveRouterBase } from "./config/runtime-config.js";
import { AuthProvider } from "./contexts/auth-context.tsx";
import "./styles/design-system.css";
import "./styles/index.css";

const routerBase = resolveRouterBase(import.meta.env.BASE_URL);
const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter basename={routerBase}>
        <App />
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
);
