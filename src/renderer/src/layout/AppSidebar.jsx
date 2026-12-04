import { Burger, NavLink, ScrollArea, Stack } from "@mantine/core";
import { IconCloudUpload, IconHistory, IconPlus, IconSettings } from "@tabler/icons-react";
import UpdatesControl from "./UpdatesControl";
import ExportStatusControl from "./ExportStatusControl";

export default function AppSidebar({
  activeView,
  onNavigate,
  collapsed = true,
  onToggle = () => {},
}) {
  const navItems = [
    { id: "new-order", label: "New order", icon: IconPlus },
    { id: "bulk-orders", label: "Bulk orders", icon: IconCloudUpload },
    { id: "history", label: "History", icon: IconHistory },
    { id: "settings", label: "Settings", icon: IconSettings },
  ];

  return (
    <aside
      className="app-sidebar"
      data-collapsed={collapsed ? "true" : undefined}
    >
      <div className="app-brand">
        <Burger
          size="sm"
          opened={!collapsed}
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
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
                classNames={{
                  body: "app-nav-body",
                  section: "app-nav-section",
                }}
                active={activeView === item.id}
                onClick={() => onNavigate(item.id)}
                leftSection={<Icon size={18} />}
                label={item.label}
                title={item.label}
                aria-label={item.label}
                style={{ textAlign: "left" }}
              />
            );
          })}
        </Stack>
      </ScrollArea>
      <ExportStatusControl collapsed={collapsed} />
      <UpdatesControl collapsed={collapsed} />
    </aside>
  );
}
