import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import './index.css'
import './i18n';  

// 🔥 1. Ingiza AOS na CSS yake
import AOS from 'aos';
import 'aos/dist/aos.css';

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

// 2. Unda QueryClient
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});

// 🔥 3. Anzisha AOS (Weka hapa nje kabla ya render)
AOS.init({
  duration: 800, // Muda wa animation
  once: true,    // Ifanye kazi mara moja tu
  offset: 100,   // Ianze kutokea ikiwa imesogea 100px
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/* 4. Funga App yako yote hapa */}
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>
);