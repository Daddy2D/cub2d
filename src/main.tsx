import "./styles.css";
import React from "react";
import ReactDOM from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App";
import { migrateLegacyStorage } from "./storage/legacyMigration";

migrateLegacyStorage();

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    const banner = document.createElement("div");
    banner.className = "update-banner";
    banner.innerHTML =
      '<span>Доступна новая версия.</span><button type="button">Обновить</button>';
    banner.querySelector("button")?.addEventListener("click", () => {
      void updateSW(true);
    });
    document.body.appendChild(banner);
  },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
