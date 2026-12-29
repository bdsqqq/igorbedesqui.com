export const Button = ({
  icon: _i,
  ...p
}: React.ComponentProps<"button"> & { icon?: unknown }) => <button {...p} />;
