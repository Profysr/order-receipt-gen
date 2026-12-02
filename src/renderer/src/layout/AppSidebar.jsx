import { NavLink, ScrollArea, Stack } from "@mantine/core";
import { IconCloudUpload, IconHistory, IconPlus } from "@tabler/icons-react";
import appIcon from "../../../../resources/icon.png";

export default function AppSidebar({ activeView, onNavigate }) {
  const navItems = [
    { id: "new-order", label: "New order", icon: IconPlus },
    { id: "bulk-orders", label: "Bulk orders", icon: IconCloudUpload },
    { id: "history", label: "History", icon: IconHistory },
  ];

  return (
    <aside className="app-sidebar">
      <div className="app-brand">
        <img
          src={appIcon}
          alt="Amazon Order Preview"
          style={{ width: 40, height: 40, display: "block" }}
        />
      </div>
      <ScrollArea
        style={{ flex: "1 1 auto", minHeight: 0 }}
        offsetScrollbars="y"
      >
        <Stack gap={4} p="sm">
          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.id}
                component="button"
                className="app-nav-link"
                active={activeView === item.id}
                onClick={() => onNavigate(item.id)}
                leftSection={<Icon size={16} />}
                label={item.label}
                style={{ textAlign: "left" }}
              />
            );
          })}
        </Stack>
      </ScrollArea>
    </aside>
  );
}
