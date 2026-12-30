import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./app/App";
import "./styles/global.css";

const container = document.getElementById("root")!;
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

const hasPrerenderedContent =
  container.childNodes.length > 0 && container.innerHTML.trim() !== "<!--app-html-->";

if (hasPrerenderedContent) {
  hydrateRoot(container, app);
} else {
  createRoot(container).render(app);
}
