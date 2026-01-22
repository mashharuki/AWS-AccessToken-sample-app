import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.tsx";
import { AuthProvider } from "./contexts/auth-context.tsx";
import { resolveRouterBase } from "./config/runtime-config.js";
import "./styles/index.css";

const routerBase = resolveRouterBase(import.meta.env.BASE_URL);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter basename={routerBase}>
        <App />
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
);
