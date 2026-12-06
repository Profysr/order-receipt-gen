import { useState } from "react";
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
  const [hovered, setHovered] = useState(null);

  const navItems = [
    { id: "new-order", label: "New order", icon: IconPlus },
    { id: "bulk-orders", label: "Bulk orders", icon: IconCloudUpload, color: "teal" },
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
            const isActive = activeView === item.id;
            const isHighlighted = hovered === item.id;

            return (
              <NavLink
                key={item.id}
                component="button"
                className="app-nav-link"
                classNames={{
                  body: "app-nav-body",
                  section: "app-nav-section",
                }}
                active={isActive}
                onClick={() => onNavigate(item.id)}
                onMouseEnter={() => setHovered(item.id)}
                onMouseLeave={() => setHovered(null)}
                leftSection={<Icon size={18} />}
                label={item.label}
                title={item.label}
                aria-label={item.label}
                style={(theme) => {
                  // Items with their own color get a dark fill so they stand
                  // apart; the rest keep the accent look from styles.css.
                  if (!item.color) return { textAlign: "left" };
                  const c = theme.colors[item.color];
                  return {
                    textAlign: "left",
                    color: isActive
                      ? theme.white
                      : isHighlighted
                        ? c[8]
                        : undefined,
                    background: isActive
                      ? c[8]
                      : isHighlighted
                        ? c[0]
                        : undefined,
                    fontWeight: isActive ? 600 : 500,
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
