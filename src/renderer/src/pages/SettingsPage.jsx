import { useEffect, useState } from "react";
import { Alert, Button, Group, Paper, Stack, Text } from "@mantine/core";
import { IconAlertCircle, IconDatabase, IconFolder, IconPhoto } from "@tabler/icons-react";
import "./SettingsPage.css";

// Lets the user pick where app data is stored and where bulk-order source
// images are kept. Falls back to Electron's default userData folder for app
// data, so the app keeps working out of the box.
export default function SettingsPage() {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState("");
  const [choosing, setChoosing] = useState(false);
  const [choosingBulkImages, setChoosingBulkImages] = useState(false);
  const [bulkImageError, setBulkImageError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const request = window.orderApi?.dataInfo
      ? window.orderApi.dataInfo()
      : Promise.reject(new Error("The application API is unavailable."));
    request
      .then((data) => {
        if (active) {
          setInfo(data);
          setError("");
          setBulkImageError("");
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : String(loadError));
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const handleChooseFolder = async () => {
    setChoosing(true);
    try {
      await window.orderApi.dataChooseFolder();
      // A successful pick restarts the app with the new folder, so this page
      // unmounts before anything below matters.
    } catch {
      // The picker was cancelled or failed; nothing changes.
    } finally {
      setChoosing(false);
    }
  };

  const handleChooseBulkImagesFolder = async () => {
    setChoosingBulkImages(true);
    setBulkImageError("");
    try {
      const result = await window.orderApi.bulkImagesChooseFolder();
      if (result?.canceled) return;
      setInfo((current) => (current ? { ...current, bulkImageRoot: result.directory } : current));
    } catch (pickError) {
      setBulkImageError(pickError instanceof Error ? pickError.message : String(pickError));
    } finally {
      setChoosingBulkImages(false);
    }
  };

  if (error) {
    return (
      <div className="app-page settings-page">
        <Alert color="red" icon={<IconAlertCircle size={16} />} title="Could not load settings">
          {error}
          <Button variant="light" size="xs" mt="sm" onClick={() => setAttempt((value) => value + 1)}>
            Retry
          </Button>
        </Alert>
      </div>
    );
  }

  return (
    <div className="app-page settings-page">
      <Paper withBorder p="md" radius="sm" className="settings-panel">
        <Text fw={700} size="lg" mb="sm">
          Settings
        </Text>

        <Stack gap="md">
          <div className="settings-section">
          <div className="settings-section-title">Data location</div>
          <Text size="sm" c="dimmed" mb="sm">
            Orders, the SQLite database and product images are stored in the
            data folder below. Pick another folder to move the app to a
            different drive or location.
          </Text>

          {info && (
            <Stack gap="sm" mb="sm">
              <div>
                <Text size="xs" c="dimmed" mb={4}>
                  Current data folder
                </Text>
                <div className="settings-path">{info.currentRoot}</div>
              </div>
              <div>
                <Text size="xs" c="dimmed" mb={4}>
                  Default folder (used when none is chosen)
                </Text>
                <div className="settings-path settings-path-muted">
                  {info.defaultRoot}
                </div>
              </div>

              <div className="settings-stats">
                <span className="settings-stat">
                  <IconDatabase size={14} stroke={1.5} />
                  {info.orderCount} order{info.orderCount === 1 ? "" : "s"}
                </span>
                <span className="settings-stat">
                  <IconPhoto size={14} stroke={1.5} />
                  {info.imageCount} image{info.imageCount === 1 ? "" : "s"}
                </span>
              </div>
            </Stack>
          )}

          <Button
            leftSection={<IconFolder size={16} stroke={1.5} />}
            loading={choosing}
            disabled={choosing}
            onClick={handleChooseFolder}
            variant="default"
          >
            Choose another folder…
          </Button>

          <Text size="xs" c="dimmed" mt="sm">
            Changing the folder while the app holds orders or images restarts
            the app and starts with an empty database in the new folder. Your
            existing data stays where it is and is not moved automatically.
          </Text>
          </div>

          <div className="settings-section">
            <div className="settings-section-title">Bulk order images</div>
            <Text size="sm" c="dimmed" mb="sm">
              The app creates a bulk-images folder inside the current data location by default.
              You can choose another folder for the PNG or JPG source images used by bulk orders.
              In the spreadsheet, the productImage column must contain the exact file name, such as xyz.png.
            </Text>

            {info && (
              <Stack gap="sm" mb="sm">
                <div>
                  <Text size="xs" c="dimmed" mb={4}>
                    Current bulk images folder
                  </Text>
                  <div className="settings-path">{info.bulkImageRoot}</div>
                </div>
                <div>
                  <Text size="xs" c="dimmed" mb={4}>
                    Default folder (used when none is chosen)
                  </Text>
                  <div className="settings-path settings-path-muted">
                    {info.defaultBulkImageRoot}
                  </div>
                </div>
              </Stack>
            )}

            {bulkImageError && (
              <Alert color="red" icon={<IconAlertCircle size={16} />} mb="sm">
                {bulkImageError}
              </Alert>
            )}

            <Button
              leftSection={<IconFolder size={16} stroke={1.5} />}
              loading={choosingBulkImages}
              disabled={choosingBulkImages}
              onClick={handleChooseBulkImagesFolder}
              variant="default"
            >
              Choose another folder…
            </Button>

            <Text size="xs" c="dimmed" mt="sm">
              A missing or unreadable image marks its spreadsheet row with an error.
            </Text>
          </div>
        </Stack>
      </Paper>
    </div>
  );
}
