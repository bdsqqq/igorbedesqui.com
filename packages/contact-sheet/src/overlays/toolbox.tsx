import type { ReactNode } from "react";
export const ToolboxItem = ({
  children,
}: {
  name: string;
  children: ReactNode;
}) => <div hidden>{children}</div>;
