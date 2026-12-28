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
      <div
        ref={layerRef}
        data-annotations={name}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-100 overflow-x-clip font-mono text-[10px] leading-none text-primary"
      >
        {children}
      </div>
    </>
  );
}
