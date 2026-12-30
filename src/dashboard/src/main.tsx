import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { IconContext } from "@phosphor-icons/react";
import { queryClient } from "./lib/query-client";
import { BrowserRouter } from "react-router";
import { ErrorBoundary } from "@/components/ErrorBoundary";

import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <IconContext.Provider value={{ weight: "bold" }}>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </QueryClientProvider>
      </IconContext.Provider>
    </ErrorBoundary>
  </React.StrictMode>,
);
