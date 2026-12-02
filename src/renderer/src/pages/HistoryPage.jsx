import SavedOrdersPage from './components/SavedOrdersPage'

/**
 * History page: the orders saved in the database.
 */
function HistoryPage({ onEdit }) {
  return (
    <div className="app-page">
      <SavedOrdersPage onEdit={onEdit} />
    </div>
  )
}

export default HistoryPage
