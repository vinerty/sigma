import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { PortalProvider } from "./portal";
import "./index.css";

class ErrorScreen extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <main className="page-main">
          <div className="page-title">
            <span className="eyebrow">500</span>
            <h1>Не удалось открыть страницу</h1>
            <p>Обновите страницу. Если ошибка повторится, редакция уже получит запись в журнале сервера.</p>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorScreen>
      <PortalProvider>
        <App />
      </PortalProvider>
    </ErrorScreen>
  </React.StrictMode>,
);
