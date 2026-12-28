import type { ReactNode, Ref } from "react";
import { ToolboxItem } from "@/components/toolbox";
import { Button } from "~/routes/library/button/-button";

export function AnnotationLayer({
  name,
  icon,
  visible,
  onToggle,
  layerRef,
  children,
}: {
  name: string;
  icon: ReactNode;
  visible: boolean;
  onToggle: () => void;
  layerRef: Ref<HTMLDivElement>;
  children: ReactNode;
}) {
  return (
    <>
      <ToolboxItem name={`${name}-overlay`}>
        <Button
          aria-pressed={visible}
          aria-label={`toggle ${name} overlay`}
          className="ak-frame-join-item"
          onClick={onToggle}
          icon={icon}
        />
      </ToolboxItem>
      {/* above the page, including its z-31 media, but under the grain at z-40. */}
      <div
        ref={layerRef}
        data-annotations={name}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-35 overflow-x-clip font-mono text-[10px] leading-none text-danger"
      >
        {children}
      </div>
    </>
  );
}
