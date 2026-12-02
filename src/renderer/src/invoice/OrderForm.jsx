import { useState } from 'react'
import {
  Button,
  Divider,
  Fieldset,
  Grid,
  Group,
  Select,
  Stack,
  Text,
  TextInput,
  Title
} from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import { SHIPPING_SERVICES, US_STATES } from '../../../shared/order.js'

function readImageAsBase64(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })
}

function digitsOnly(value, maxLength) {
  return String(value ?? '').replace(/\D/g, '').slice(0, maxLength)
}

// Tracking IDs are numeric for USPS but start with "1Z" for UPS.
function trackingOnly(value) {
  return String(value ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 30)
}

function zipOnly(value) {
  return String(value ?? '').replace(/[^\d-]/g, '').slice(0, 10)
}

export default function OrderForm({
  form,
  onSave,
  onPreview = null,
  saving = false,
  submitLabel = 'Save order',
  showHeader = true
}) {
  const [imagePreview, setImagePreview] = useState(
    () => form.values.items?.[0]?.productImage || ''
  )

  const handleImageChange = async (event) => {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    const base64 = await readImageAsBase64(file)
    setImagePreview(base64)
    form.setFieldValue('items.0.productImage', base64)
  }

  const handleRemoveImage = () => {
    setImagePreview('')
    form.setFieldValue('items.0.productImage', '')
  }

  return (
    <form
      onSubmit={(event) => event.preventDefault()}
      noValidate
      style={{ display: "flex", flexDirection: "column" }}
    >
      {showHeader && (
        <Group
          justify="space-between"
          align="flex-start"
          gap="sm"
          mb="sm"
          wrap="nowrap"
        >
          <div>
            <Title order={3}>New order</Title>
            <Text size="xs" c="dimmed">
              Fill the order details and save to the database.
            </Text>
          </div>
          <Group gap="xs">
            {onPreview && (
              <Button type="button" variant="default" onClick={onPreview}>
                Preview
              </Button>
            )}
            <Button type="button" onClick={onSave} loading={saving}>
              {submitLabel}
            </Button>
          </Group>
        </Group>
      )}

      <Stack gap="sm">
        <section>
          <Title order={4}>Sender</Title>
          <Grid gutter="xs" mt={6} align="flex-end">
            <Grid.Col span={{ base: 12, sm: 8 }}>
              <TextInput
                label="Sender name"
                placeholder="EPIC TRADINGS LLC"
                required
                key={form.key("senderName")}
                {...form.getInputProps("senderName")}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 4 }}>
              <TextInput
                label="Sender zip code"
                placeholder="30253-5029"
                required
                key={form.key("senderZip")}
                {...form.getInputProps("senderZip")}
                onChange={(event) =>
                  form.setFieldValue(
                    "senderZip",
                    zipOnly(event.currentTarget.value),
                  )
                }
              />
            </Grid.Col>
          </Grid>
        </section>

        <Divider />

        <section>
          <Title order={4}>Order</Title>
          <Grid gutter="xs" mt={6} align="flex-end">
            <Grid.Col span={{ base: 12, sm: 6, lg: 4 }}>
              <TextInput
                label="Order ID"
                placeholder="111-123456-12345678"
                required
                key={form.key("orderId")}
                {...form.getInputProps("orderId")}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3, lg: 3 }}>
              <TextInput
                label="Shipping date"
                type="date"
                required
                key={form.key("shippingDate")}
                {...form.getInputProps("shippingDate")}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3, lg: 3 }}>
              <TextInput
                label="Expected delivery"
                type="date"
                required
                key={form.key("expectedDelivery")}
                {...form.getInputProps("expectedDelivery")}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3, lg: 2 }}>
              <TextInput
                label="Purchase date"
                type="date"
                required
                key={form.key("purchaseDate")}
                {...form.getInputProps("purchaseDate")}
              />
            </Grid.Col>
          </Grid>
        </section>

        <Divider />

        <section>
          <Title order={4}>Customer</Title>
          <Grid gutter="xs" mt={6} align="flex-end">
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInput
                label="Customer name"
                placeholder="Corrie MacAllister"
                required
                key={form.key("customerName")}
                {...form.getInputProps("customerName")}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInput
                label="Dest street"
                placeholder="Loon Lake"
                required
                key={form.key("destStreet")}
                {...form.getInputProps("destStreet")}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3 }}>
              <Select
                label="Dest state"
                placeholder="WA"
                data={US_STATES}
                allowDeselect={false}
                searchable
                required
                key={form.key("destState")}
                {...form.getInputProps("destState")}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3 }}>
              <TextInput
                label="Dest zip"
                placeholder="99148-9625"
                required
                key={form.key("destZip")}
                {...form.getInputProps("destZip")}
                onChange={(event) =>
                  form.setFieldValue(
                    "destZip",
                    zipOnly(event.currentTarget.value),
                  )
                }
              />
            </Grid.Col>
          </Grid>
        </section>

        <Divider />

        {/* <section>
          <Title order={4}>Item</Title>
          <Grid gutter="xs" mt={6} align="flex-end">
            <Grid.Col span={{ base: 12, sm: 6, lg: 4 }}>
              <TextInput
                label="Product name"
                placeholder="French Avenue Liquid Brunet Limited Edition Extrait"
                required
                key={form.key('items.0.productName')}
                {...form.getInputProps('items.0.productName')}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3, lg: 2 }}>
              <TextInput
                label="ASIN"
                placeholder="B0GGJHDKN2"
                required
                key={form.key('items.0.asin')}
                {...form.getInputProps('items.0.asin')}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 3, lg: 2 }}>
              <TextInput
                label="SKU"
                placeholder="VY-NQQG-83TI"
                required
                key={form.key('items.0.sku')}
                {...form.getInputProps('items.0.sku')}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 4, lg: 2 }}>
              <TextInput
                label="Order item ID"
                placeholder="173396920676201"
                required
                key={form.key('items.0.orderItemId')}
                {...form.getInputProps('items.0.orderItemId')}
                onChange={(event) =>
                  form.setFieldValue('items.0.orderItemId', digitsOnly(event.currentTarget.value, 20))
                }
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 4, lg: 2 }}>
              <TextInput
                label="Quantity"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                placeholder="1"
                required
                key={form.key('items.0.quantity')}
                {...form.getInputProps('items.0.quantity')}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 4, lg: 2 }}>
              <TextInput
                label="Unit price"
                placeholder="67.99"
                required
                key={form.key('items.0.unitPrice')}
                {...form.getInputProps('items.0.unitPrice')}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 6, sm: 4, lg: 2 }}>
              <TextInput
                label="Tax"
                placeholder="5.44"
                required
                key={form.key('tax')}
                {...form.getInputProps('tax')}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 4, lg: 2 }}>
              <Fieldset legend="Product image">
                <Stack gap="xs">
                  <input
                    type="file"
                    accept="image/*"
                    id="image-input-0"
                    onChange={handleImageChange}
                    style={{ display: 'none' }}
                  />
                  <Button
                    type="button"
                    size="xs"
                    onClick={() => document.getElementById('image-input-0')?.click()}
                  >
                    {imagePreview ? 'Change image' : 'Choose image'}
                  </Button>
                  {imagePreview && (
                    <Group gap="xs" align="center">
                      <img
                        src={imagePreview}
                        alt="Product preview"
                        style={{
                          width: 60,
                          height: 60,
                          objectFit: 'cover',
                          borderRadius: 4,
                          border: '1px solid #ddd'
                        }}
                      />
                      <Button
                        type="button"
                        size="xs"
                        variant="default"
                        color="red"
                        onClick={handleRemoveImage}
                      >
                        <IconTrash size={14} />
                      </Button>
                    </Group>
                  )}
                </Stack>
              </Fieldset>
            </Grid.Col>
          </Grid>
        </section> */}

        <section>
          <Title order={4}>Item</Title>

          <div className="item-layout">
            {/* Left: Product image */}
            <div className="item-image">
              <Fieldset legend="Product image">
                <Stack gap="xs">
                  <input
                    type="file"
                    accept="image/*"
                    id="image-input-0"
                    onChange={handleImageChange}
                    style={{ display: "none" }}
                  />

                  <Button
                    type="button"
                    size="xs"
                    onClick={() =>
                      document.getElementById("image-input-0")?.click()
                    }
                  >
                    {imagePreview ? "Change image" : "Choose image"}
                  </Button>

                  {imagePreview && (
                    <Group gap="xs" align="center">
                      <img
                        src={imagePreview}
                        alt="Product preview"
                        style={{
                          width: 80,
                          height: 80,
                          objectFit: "cover",
                          borderRadius: 4,
                          border: "1px solid #ddd",
                        }}
                      />

                      <Button
                        type="button"
                        size="xs"
                        variant="default"
                        color="red"
                        onClick={handleRemoveImage}
                      >
                        <IconTrash size={14} />
                      </Button>
                    </Group>
                  )}
                </Stack>
              </Fieldset>
            </div>

            {/* Right: Product fields */}
            <div className="item-fields">
              <div className="field-product-name">
                <TextInput
                  label="Product name"
                  placeholder="French Avenue Liquid Brunet Limited Edition Extrait"
                  required
                  key={form.key("items.0.productName")}
                  {...form.getInputProps("items.0.productName")}
                />
              </div>

              <div className="field-asin">
                <TextInput
                  label="ASIN"
                  placeholder="B0GGJHDKN2"
                  required
                  key={form.key("items.0.asin")}
                  {...form.getInputProps("items.0.asin")}
                />
              </div>

              <div className="field-sku">
                <TextInput
                  label="SKU"
                  placeholder="VY-NQQG-83TI"
                  required
                  key={form.key("items.0.sku")}
                  {...form.getInputProps("items.0.sku")}
                />
              </div>

              <div className="field-order-id">
                <TextInput
                  label="Order item ID"
                  placeholder="173396920676201"
                  required
                  key={form.key("items.0.orderItemId")}
                  {...form.getInputProps("items.0.orderItemId")}
                  onChange={(event) =>
                    form.setFieldValue(
                      "items.0.orderItemId",
                      digitsOnly(event.currentTarget.value, 20),
                    )
                  }
                />
              </div>

              <div className="field-quantity">
                <TextInput
                  label="Quantity"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  placeholder="1"
                  required
                  key={form.key("items.0.quantity")}
                  {...form.getInputProps("items.0.quantity")}
                />
              </div>

              <div className="field-unit-price">
                <TextInput
                  label="Unit price"
                  placeholder="67.99"
                  required
                  key={form.key("items.0.unitPrice")}
                  {...form.getInputProps("items.0.unitPrice")}
                />
              </div>

              <div className="field-tax">
                <TextInput
                  label="Tax"
                  placeholder="5.44"
                  required
                  key={form.key("tax")}
                  {...form.getInputProps("tax")}
                />
              </div>
            </div>
          </div>
        </section>

        <Divider />

        <section>
          <Title order={4}>Shipping</Title>
          <Grid gutter="xs" mt={6} align="flex-end">
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <Select
                label="Shipping service"
                placeholder="USPS Priority Mail"
                data={SHIPPING_SERVICES}
                allowDeselect={false}
                searchable
                required
                key={form.key("shippingService")}
                {...form.getInputProps("shippingService")}
              />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInput
                label="Tracking ID"
                placeholder="9201990367007536409945"
                required
                key={form.key("trackingId")}
                {...form.getInputProps("trackingId")}
                onChange={(event) =>
                  form.setFieldValue(
                    "trackingId",
                    trackingOnly(event.currentTarget.value),
                  )
                }
              />
            </Grid.Col>
          </Grid>
        </section>
      </Stack>
    </form>
  );
}
