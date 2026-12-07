import { Burger, NavLink, ScrollArea, Stack } from "@mantine/core";
import {
  IconCloudUpload,
  IconHistory,
  IconPlus,
  IconSettings,
} from "@tabler/icons-react";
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
    {
      id: "bulk-orders",
      label: "Bulk orders",
      icon: IconCloudUpload,
      color: "teal",
    },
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
        style={{ flex: "1 1 auto", minHeight: 0, padding: 0 }}
        offsetScrollbars="y"
        p="0"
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
                style={(theme) => {
                  // Colored items keep their dark fill in every state (idle,
                  // hover, active) so they always stand apart from the menus
                  // that follow the accent look in styles.css.
                  if (!item.color) return { textAlign: "left" };
                  const c = theme.colors[item.color];
                  return {
                    textAlign: "left",
                    color: theme.white,
                    background: c[8],
                    fontWeight: 600,
                  };
                }}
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
