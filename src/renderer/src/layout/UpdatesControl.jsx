import { useEffect, useState } from "react";
import { Button, Loader, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconRefresh } from "@tabler/icons-react";

const LABELS = {
  idle: "Check for updates",
  checking: "Checking…",
  available: "Download update",
  downloading: "Downloading…",
  downloaded: "Restart & install",
  none: "Check again",
  error: "Try again",
  inactive: "Updates unavailable",
};

export default function UpdatesControl({ collapsed = false }) {
  const [status, setStatus] = useState("idle");
  const [version, setVersion] = useState(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const unsubscribe = window.orderApi.onUpdateStatus((payload) => {
      setStatus(payload.status);
      if (payload.version) setVersion(payload.version);
      if (payload.status === "downloading") setProgress(payload.progress ?? 0);

      // One toast per outcome, all from the event stream: the invoke promise
      // rejects too, so notifying there as well would double up.
      if (payload.status === "none") {
        notifications.show({
          title: "No updates available",
          message: `You are running the latest version${
            payload.version ? ` (v${payload.version})` : ""
          }.`,
          color: "blue",
        });
      } else if (payload.status === "downloaded") {
        notifications.show({
          title: "Update ready to install",
          message: `Version ${payload.version} has been downloaded. Restart the app to install it.`,
          color: "green",
          autoClose: false,
        });
      } else if (payload.status === "error") {
        notifications.show({
          title: "Update failed",
          message: payload.error || "Could not reach the update server.",
          color: "red",
        });
      }
    });
    return unsubscribe;
  }, []);

  const handleClick = async () => {
    try {
      if (status === "available") {
        setStatus("downloading");
        setProgress(0);
        await window.orderApi.downloadAndInstall();
      } else if (status === "downloaded") {
        await window.orderApi.installNow();
      } else if (status === "idle" || status === "none" || status === "error") {
        setStatus("checking");
        const result = await window.orderApi.checkForUpdates();
        // The updater only runs in a packaged build; outside one nothing was
        // checked, so say so instead of leaving the button on "Checking…".
        if (result && result.active === false) {
          setStatus("inactive");
          if (result.version) setVersion(result.version);
        }
      }
    } catch {
      // The matching "Update failed" toast arrives on the error event; this
      // only keeps the button from getting stuck on "Checking…".
      setStatus((current) =>
        current === "checking" || current === "downloading" ? "error" : current
      );
    }
  };

  const busy = status === "checking" || status === "downloading";
  const label =
    status === "downloading"
      ? `Downloading ${Math.round(progress)}%`
      : LABELS[status];

  return (
    <div className="app-updates">
      <Button
        fullWidth
        size="xs"
        variant="filled"
        color="#5f3dc4"
        px={collapsed ? 0 : undefined}
        leftSection={
          status === "checking" ? (
            <Loader size={14} color="#fff" />
          ) : (
            <IconRefresh size={14} />
          )
        }
        disabled={busy || status === "inactive"}
        onClick={handleClick}
        title={label}
        aria-label={label}
      >
        {collapsed ? null : label}
      </Button>
      {!collapsed && version && (
        <Text size="xs" c="dimmed" ta="center" mt={4}>
          v{version}
        </Text>
      )}
    </div>
  );
}
