import { useCallback, useState } from 'react'
import AppSidebar from './layout/AppSidebar'
import AppToolbar from './layout/AppToolbar'
import NewOrderPage from './pages/NewOrderPage'
import HistoryPage from './pages/HistoryPage'

const viewNames = {
  'new-order': 'New Order',
  history: 'History'
}

function App() {
  const [activeView, setActiveView] = useState('new-order')
  const [orderSession, setOrderSession] = useState(0)
  const [editOrder, setEditOrder] = useState(null)

  const handleNavigate = useCallback((view) => {
    setActiveView(view)
    if (view === 'new-order') {
      setEditOrder(null)
      setOrderSession((value) => value + 1)
    }
  }, [])

  const handleEditOrder = useCallback((order) => {
    setEditOrder(order)
    setActiveView('new-order')
    setOrderSession((value) => value + 1)
  }, [])

  return (
    <div className="app-shell">
      <AppSidebar
        activeView={activeView}
        onNavigate={handleNavigate}
      />
      <div className="app-main">
        <AppToolbar viewName={viewNames[activeView]} />
        <main className="app-workspace">
          {activeView === 'new-order' ? (
            <NewOrderPage key={orderSession} editOrder={editOrder} />
          ) : (
            <HistoryPage onEdit={handleEditOrder} />
          )}
        </main>
      </div>
    </div>
  )
}

export default App
