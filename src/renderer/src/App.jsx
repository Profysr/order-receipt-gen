import { useCallback, useState } from "react";
import AppSidebar from "./layout/AppSidebar";
import NewOrderPage from "./pages/NewOrderPage";
import HistoryPage from "./pages/HistoryPage";
import BulkOrdersPage from "./pages/BulkOrdersPage";
import SettingsPage from "./pages/SettingsPage";

function App() {
  const [activeView, setActiveView] = useState("new-order");
  const [orderSession, setOrderSession] = useState(0);
  const [editOrder, setEditOrder] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);

  const handleNavigate = useCallback((view) => {
    setActiveView(view);
    if (view === "new-order") {
      setEditOrder(null);
      setOrderSession((value) => value + 1);
    }
  }, []);

  const handleEditOrder = useCallback((order) => {
    setEditOrder(order);
    setActiveView("new-order");
    setOrderSession((value) => value + 1);
  }, []);

  return (
    <div className="app-shell">
      <AppSidebar
        activeView={activeView}
        onNavigate={handleNavigate}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((value) => !value)}
      />
      <div className="app-main">
        <main className="app-workspace">
          {activeView === "new-order" && (
            <NewOrderPage key={orderSession} editOrder={editOrder} />
          )}
          {activeView === "history" && <HistoryPage onEdit={handleEditOrder} />}
          {activeView === "bulk-orders" && <BulkOrdersPage />}
          {activeView === "settings" && <SettingsPage />}
        </main>
      </div>
    </div>
  );
}

export default App;
