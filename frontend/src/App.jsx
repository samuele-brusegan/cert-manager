import { NavLink, Route, Routes, Navigate } from "react-router-dom";
import Dashboard from "./pages/Dashboard.jsx";
import CA from "./pages/CA.jsx";
import ProxyHosts from "./pages/ProxyHosts.jsx";
import Certificates from "./pages/Certificates.jsx";
import Scripts from "./pages/Scripts.jsx";
import Settings from "./pages/Settings.jsx";
import Hosts from "./pages/Hosts.jsx";
import Login from "./pages/Login.jsx";
import Icon from "./components/Icon.jsx";
import { useAuth } from "./components/AuthContext.jsx";
import { useEffect, useState } from "react";

const nav = [
  { to: "/", label: "Dashboard", icon: "dashboard", end: true },
  { to: "/ca", label: "CA Root", icon: "shield" },
  { to: "/certificates", label: "Certificati SSL", icon: "lock" },
  { to: "/proxy-hosts", label: "Proxy Hosts", icon: "globe" },
  { to: "/hosts", label: "File Hosts", icon: "list" },
  { to: "/scripts", label: "Script di Trust", icon: "download" },
  { to: "/settings", label: "Impostazioni", icon: "settings" },
];

export default function App() {
  const auth = useAuth();
  // Sidebar: rail di icone di default, si apre passando il mouse sopra;
  // il pin la mantiene aperta in modo permanente.
  const [pinned, setPinned] = useState(
    () => window.localStorage.getItem("cert-manager-sidebar") === "pinned",
  );
  const [hover, setHover] = useState(false);
  const open = pinned || hover;
  // Le etichette compaiono solo dopo la fine dell'animazione di apertura.
  const [labels, setLabels] = useState(pinned);
  useEffect(() => {
    if (!open) {
      setLabels(false);
      return;
    }
    if (pinned) {
      setLabels(true);
      return;
    }
    const t = setTimeout(() => setLabels(true), 200);
    return () => clearTimeout(t);
  }, [open, pinned]);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = window.localStorage.getItem("cert-manager-theme");
    return saved ? saved === "dark" : window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    window.localStorage.setItem("cert-manager-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  function togglePin() {
    setPinned((value) => {
      const next = !value;
      window.localStorage.setItem(
        "cert-manager-sidebar",
        next ? "pinned" : "collapsed",
      );
      return next;
    });
  }

  if (auth.phase === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-400">
        Caricamento…
      </div>
    );
  }
  if (auth.phase === "setup" || auth.phase === "login") {
    return <Login />;
  }

  return (
    <div className="flex min-h-screen">
      <aside
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        className={`sticky top-0 flex h-screen flex-col border-r border-slate-200 bg-white transition-all duration-200 ${
          open ? "w-60" : "w-16"
        }`}
      >
        <div
          className={`flex items-center gap-2 px-5 py-5 ${
            open ? "justify-between" : "flex-col justify-center px-0"
          }`}
        >
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
              <Icon name="lock" className="h-5 w-5" />
            </div>
            {labels && (
              <div>
                <div className="font-semibold leading-tight">Cert Manager</div>
                <div className="text-xs text-slate-400">X.509 &amp; NPM</div>
              </div>
            )}
          </div>
          <button
            onClick={togglePin}
            aria-pressed={pinned}
            className={`btn-ghost flex-shrink-0 rounded-lg p-1.5 text-slate-500 ${
              pinned ? "bg-brand-50 text-brand-700" : ""
            }`}
            title={
              pinned
                ? "Chiudi la barra laterale"
                : "Tieni la barra laterale aperta"
            }
            aria-label={pinned ? "Chiudi la barra laterale" : "Tieni la barra laterale aperta"}
          >
            <Icon name="menu" className="h-5 w-5" />
          </button>
        </div>
        <nav className={`flex-1 space-y-1 ${open ? "px-3" : "px-2"}`}>
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              title={open ? undefined : n.label}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg py-2 text-sm font-medium transition-colors ${
                  open ? "px-3" : "justify-center px-0"
                } ${
                  isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-100"
                }`
              }
            >
              <Icon name={n.icon} className="h-5 w-5 flex-shrink-0" />
              {labels && n.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-200 px-3 py-3">
          <div
            className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${
              open ? "justify-between" : "flex-col justify-center"
            }`}
          >
            {labels && (
              <span className="truncate text-xs text-slate-500" title={auth.user?.email}>
                {auth.user?.email}
              </span>
            )}
            <button
              onClick={() => setDarkMode((value) => !value)}
              className="btn-ghost flex-shrink-0 p-1.5 text-slate-500"
              title={darkMode ? "Attiva tema chiaro" : "Attiva tema scuro"}
              aria-label={darkMode ? "Attiva tema chiaro" : "Attiva tema scuro"}
            >
              <Icon name={darkMode ? "sun" : "moon"} className="h-4 w-4" />
            </button>
            <button
              onClick={auth.logout}
              className="btn-ghost flex-shrink-0 p-1.5 text-slate-500 hover:text-red-600"
              title="Esci"
              aria-label="Esci"
            >
              <Icon name="logout" className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-8 py-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/ca" element={<CA />} />
            <Route path="/proxy-hosts" element={<ProxyHosts />} />
            <Route path="/hosts" element={<Hosts />} />
            <Route path="/certificates" element={<Certificates />} />
            <Route path="/scripts" element={<Scripts />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
