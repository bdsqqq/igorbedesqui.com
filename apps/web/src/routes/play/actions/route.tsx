import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/route-catalog";
import * as Ariakit from "@ariakit/react";

const menuItemClass =
  "ak-layer ak-layer-transparent ak-frame ak-frame-field/1 hover:ak-state-8 data-active-item:ak-state-8 disabled:ink-muted cursor-default";

function Example() {
  const menu = Ariakit.useMenuStore();
  const placement = Ariakit.useStoreState(menu, "currentPlacement");
  return (
    <Ariakit.MenuProvider store={menu}>
      <Ariakit.MenuButton className="flex items-center gap-1 justify-self-start">
        Actions
        <Ariakit.MenuButtonArrow />
      </Ariakit.MenuButton>
      <Ariakit.Menu
        data-side={placement.split("-")[0]}
        gutter={8}
        className="surface-popover ak-layer ak-layer-lighten-6 ak-frame ak-frame-card/1 ak-frame-border z-aboveVignette min-w-40 shadow-lg"
      >
        <Ariakit.MenuItem
          className={menuItemClass}
          onClick={() => alert("Edit")}
        >
          <span className="block px-2">Edit</span>
        </Ariakit.MenuItem>
        <Ariakit.MenuItem className={menuItemClass}>
          <span className="block px-2">Share</span>
        </Ariakit.MenuItem>
        <Ariakit.MenuItem className={menuItemClass} disabled>
          <span className="block px-2">Delete</span>
        </Ariakit.MenuItem>
        <Ariakit.MenuSeparator className="my-1 border-t border-(--ak-edge)" />
        <Ariakit.MenuItem className={menuItemClass}>
          <span className="block px-2">Report</span>
        </Ariakit.MenuItem>
      </Ariakit.Menu>
    </Ariakit.MenuProvider>
  );
}

function ActionsPlayPage() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="grid w-96 grid-cols-3 gap-8">
        <Example />
      </div>
    </div>
  );
}

const page = {
  unlisted: true,
  name: "Actions",
};

export const Route = createFileRoute("/play/actions")({
  component: ActionsPlayPage,
  staticData: { page },
  head: () => pageHead(page, "Play"),
});
