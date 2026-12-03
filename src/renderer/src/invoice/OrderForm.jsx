import { useState } from "react";
import {
  Button,
  Checkbox,
  Divider,
  Grid,
  Group,
  Select,
  Stack,
  Tabs,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  formatOrderIdInput,
  formatSkuInput,
  SHIPPING_SERVICES,
  TRACKING_MAX_LENGTH,
} from "../../../shared/order.js";
import { US_STATE_OPTIONS } from "../../../shared/us-states.js";
import { checkImageFile } from "../../../shared/image-rules.js";
import { convertToWebP } from "./imageUpload.js";
import { imageUrl } from "./imageUrl.js";

function digitsOnly(value, maxLength) {
  return String(value ?? "")
    .replace(/\D/g, "")
    .slice(0, maxLength);
}

// Tracking IDs are numeric for USPS but start with "1Z" for UPS.
function trackingOnly(value) {
  return String(value ?? "")
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, TRACKING_MAX_LENGTH);
}

function zipOnly(value) {
  return String(value ?? "")
    .replace(/[^\d-]/g, "")
    .slice(0, 10);
}

// The position right after the n-th letter or digit of the text.
function caretAfterChars(text, count) {
  if (count <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (/[A-Za-z0-9]/.test(text[i])) {
      seen += 1;
      if (seen === count) {
        // Stay behind a dash the formatter just added.
        return text[i + 1] === "-" ? i + 2 : i + 1;
      }
    }
  }
  return text.length;
}

// Live grouping for the order ID / SKU fields: the field shows the grouped
// value while the user types.
function formatInput(form, path, format) {
  return (event) => {
    const input = event.currentTarget;
    const typed = input.value
      .slice(0, input.selectionStart)
      .replace(/[^A-Za-z0-9]/g, "").length;
    const next = format(input.value);
    form.setFieldValue(path, next);
    // The regrouping moves the caret, so put it back on the same character.
    requestAnimationFrame(() => {
      if (input.value !== next) return;
      const caret = caretAfterChars(next, typed);
      input.setSelectionRange(caret, caret);
    });
  };
}

export default function OrderForm({
  form,
  onAction,
  actionLabel = "Save",
  saving = false,
  showHeader = true,
  preview = null,
}) {
  const [imagePreview, setImagePreview] = useState(() =>
    imageUrl(form.values.items?.[0]?.productImage || ""),
  );

  const handleImageChange = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    const problem = checkImageFile(file);
    if (problem) {
      notifications.show({
        color: "red",
        title: "Image not added",
        message: problem,
      });
      input.value = "";
      return;
    }

    try {
      if (!window.orderApi?.saveImage) {
        throw new Error("The application API is unavailable.");
      }
      const bytes = await convertToWebP(file);
      const saved = await window.orderApi.saveImage(bytes);
      setImagePreview(imageUrl(saved.path));
      form.setFieldValue("items.0.productImage", saved.path);
    } catch (error) {
      notifications.show({
        color: "red",
        title: "Image not added",
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      // Allow picking the same file again.
      input.value = "";
    }
  };

  const handleRemoveImage = () => {
    setImagePreview("");
    form.setFieldValue("items.0.productImage", "");
  };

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
          wrap="nowrap"
          className="order-form-header"
        >
          <div>
            <Title order={3}>New order</Title>
            <Text size="xs" c="dimmed">
              Fill the order details and save to the database.
            </Text>
          </div>
          <Group gap="xs" align="center" wrap="nowrap">
            <Tabs.List>
              <Tabs.Tab value="form">Form</Tabs.Tab>
              <Tabs.Tab value="preview">Preview</Tabs.Tab>
            </Tabs.List>
            <Divider orientation="vertical" />
            <Button
              type="button"
              variant="default"
              onClick={onAction}
              loading={saving}
            >
              {actionLabel}
            </Button>
          </Group>
        </Group>
      )}

      <Tabs.Panel value="form">
        <Stack gap="md">
          <section className="order-section">
            <Title order={4} className="order-section-title">
              Sender
            </Title>
            <Grid gutter="xs" mt={6} align="flex-end">
              <Grid.Col span={{ base: 12, sm: 8 }}>
                <TextInput
                  label="Company Name"
                  placeholder="EPIC TRADINGS LLC"
                  required
                  key={form.key("senderName")}
                  {...form.getInputProps("senderName")}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 4 }}>
                <TextInput
                  label="Company Zip Code"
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

          <section className="order-section">
            <Title order={4} className="order-section-title">
              Order
            </Title>
            <Grid gutter="xs" mt={6} align="flex-end">
              <Grid.Col span={{ base: 12, sm: 6, lg: 4 }}>
                <TextInput
                  label="Order ID"
                  placeholder="111-123456-12345678"
                  required
                  key={form.key("orderId")}
                  {...form.getInputProps("orderId")}
                  onChange={formatInput(form, "orderId", formatOrderIdInput)}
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

          <section className="order-section">
            <Title order={4} className="order-section-title">
              Customer
            </Title>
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
                  label="Street Address"
                  placeholder="Loon Lake"
                  required
                  key={form.key("destStreet")}
                  {...form.getInputProps("destStreet")}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 6, sm: 3 }}>
                <Select
                  label="State"
                  placeholder="WA"
                  data={US_STATE_OPTIONS}
                  allowDeselect={false}
                  searchable
                  required
                  key={form.key("destState")}
                  {...form.getInputProps("destState")}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 6, sm: 3 }}>
                <TextInput
                  label="Zip Code"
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

          <section className="order-section">
            <Title order={4} className="order-section-title">
              Item
            </Title>

            <div className="item-layout">
              {/* Left: product image upload */}
              <div className="item-image">
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    width: "100%",
                  }}
                >
                  <div className="image-upload-label">Product image</div>

                  <div className="image-upload">
                    <input
                      type="file"
                      accept="image/*"
                      id="image-input-0"
                      onChange={handleImageChange}
                      style={{ display: "none" }}
                    />

                    {imagePreview ? (
                      <>
                        <img
                          className="image-upload-preview"
                          src={imagePreview}
                          alt="Product preview"
                        />

                        <Group gap="xs">
                          <Button
                            type="button"
                            size="xs"
                            variant="default"
                            onClick={() =>
                              document.getElementById("image-input-0")?.click()
                            }
                          >
                            Change image
                          </Button>

                          <Button
                            type="button"
                            size="xs"
                            variant="subtle"
                            color="red"
                            onClick={handleRemoveImage}
                          >
                            Remove
                          </Button>
                        </Group>
                      </>
                    ) : (
                      <>
                        <Text size="xs" c="dimmed" ta="center">
                          PNG or JPG
                        </Text>

                        <Button
                          type="button"
                          size="xs"
                          variant="default"
                          onClick={() =>
                            document.getElementById("image-input-0")?.click()
                          }
                        >
                          Choose image
                        </Button>
                      </>
                    )}
                  </div>
                </div>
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
                    onChange={formatInput(form, "items.0.sku", formatSkuInput)}
                  />
                </div>

                <div className="field-transparency">
                  <Group>
                    <Checkbox
                      key={form.key("items.0.transparency")}
                      {...form.getInputProps("items.0.transparency", {
                        type: "checkbox",
                      })}
                    />
                    <Text size="sm" c="dimmed">
                      Transparency badge
                    </Text>
                  </Group>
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

          <section className="order-section">
            <Title order={4} className="order-section-title">
              Shipping
            </Title>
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
      </Tabs.Panel>

      <Tabs.Panel value="preview">{preview}</Tabs.Panel>
    </form>
  );
}
