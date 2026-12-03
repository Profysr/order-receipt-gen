import SavedOrdersPage from './components/SavedOrdersPage'
import BatchHistoryPage from './components/BatchHistoryPage'

/**
 * History page: the orders saved in the database and the export batches that
 * were downloaded from the bulk screen.
 */
function HistoryPage({ onEdit }) {
  return (
    <div className="app-page history-page">
      <SavedOrdersPage onEdit={onEdit} />
      <BatchHistoryPage />
    </div>
  )
}

export default HistoryPage
