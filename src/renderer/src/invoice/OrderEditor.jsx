import { useCallback } from 'react'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import OrderForm from './OrderForm.jsx'

function requiredValue(label) {
  return (value) => (String(value ?? '').trim() ? null : `${label} is required`)
}

function priceValue(label) {
  return (value) => {
    const text = String(value ?? '').trim()
    if (!text) return `${label} is required`
    if (!/^\d+(\.\d{1,2})?$/.test(text)) return `${label} must be a valid amount`
    return null
  }
}

function quantityValue(value) {
  const text = String(value ?? '').trim()
  if (!text) return 'Quantity is required'
  if (!/^\d+$/.test(text) || Number(text) < 1) {
    return 'Quantity must be a whole number of 1 or more'
  }
  return null
}

/**
 * OrderEditor — owns the Mantine form state and validation for an order.
 *
 * Used by the New Order page and by the bulk-import edit modal so both
 * screens behave identically.
 *
 * - initialValues: a draft object (see createEmptyDraft / orderToDraft)
 * - onSave: called with the raw form values once validation passes
 */
export default function OrderEditor({
  initialValues,
  onSave,
  submitLabel = 'Save order',
  showHeader = true,
  saving = false,
  onPreview = null
}) {
  const form = useForm({
    mode: 'controlled',
    initialValues,
    validate: {
      orderId: requiredValue('Order ID'),
      senderName: requiredValue('Sender name'),
      senderZip: requiredValue('Sender zip code'),
      shippingDate: requiredValue('Shipping date'),
      expectedDelivery: requiredValue('Expected delivery'),
      purchaseDate: requiredValue('Purchase date'),
      customerName: requiredValue('Customer name'),
      destStreet: requiredValue('Dest street'),
      destState: requiredValue('Dest state'),
      destZip: requiredValue('Dest zip'),
      shippingService: requiredValue('Shipping service'),
      trackingId: requiredValue('Tracking ID'),
      tax: priceValue('Tax'),
      'items.0.productName': requiredValue('Product name'),
      'items.0.asin': requiredValue('ASIN'),
      'items.0.sku': requiredValue('SKU'),
      'items.0.orderItemId': requiredValue('Order item ID'),
      'items.0.quantity': quantityValue,
      'items.0.unitPrice': priceValue('Unit price')
    }
  })

  const handleSave = useCallback(() => {
    const validation = form.validate()
    if (validation.hasErrors) {
      notifications.show({
        color: 'red',
        title: 'Check the order',
        message: 'Complete the required fields before saving.'
      })
      return
    }
    onSave(form.getValues())
  }, [form, onSave])

  const handlePreview = useCallback(() => {
    onPreview(form.getValues())
  }, [form, onPreview])

  return (
    <OrderForm
      form={form}
      onSave={handleSave}
      onPreview={onPreview ? handlePreview : null}
      submitLabel={submitLabel}
      showHeader={showHeader}
      saving={saving}
    />
  )
}
