"use client";

import { cn } from "@/lib/styling";
import { Children, isValidElement, type CSSProperties, type Ref } from "react";
import { Role } from "@ariakit/react";

/**
 * @see https://html.spec.whatwg.org/multipage/syntax.html#void-elements
 */
const VOID_ELEMENTS = [
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
];

const MANUALLY_ADDED_ELEMENTS_THAT_BEHAVE_LIKE_VOID = ["video"];

export const shadowBorderStyles = "relative ak-frame [:where(&)]:ak-frame-ring";

// max-h-none!: Image caps its height inline, which would undo the snap.
const wrapperStyles =
  "block ak-layer ak-layer-darken-2 [:where(&)]:ak-frame-card/0 [&>img]:ak-frame [&>video]:ak-frame [&>img]:snap-h-6 [&>img]:max-h-none! [&>video]:snap-h-6 [&>video]:object-cover";

export type BorderProps = Omit<
  React.ComponentPropsWithRef<"span">,
  "children" | "ref"
> & {
  ref?: Ref<HTMLElement>;
} & (
    | {
        asWrapper: true;
        children: React.ReactNode;
        /** size of the full-width image or video inside; see snap-media. */
        media?: { w: number; h: number };
      }
    | { asWrapper?: false; children: React.ReactElement; media?: never }
  );

/**
 * Adds a single frame edge to a child or its media wrapper.
 *
 * The edge is a ring: it draws outside the content grid without taking space.
 * Wrappers have no bed inset; nested media derive their radius from the frame.
 * Zero-specificity defaults let canonical caller utilities override the geometry.
 *
 * This component will try to automatically detect if the child is a void element,
 * but it's not perfect, so it's recommended to explicitly set `asWrapper` to true
 * when needed.
 */
export function Border({
  children,
  asWrapper,
  media,
  className,
  style,
  ref,
  ...rest
}: BorderProps) {
  if (asWrapper) {
    const wrapperStyle: CSSProperties & { "--media-ratio"?: number } = {
      ...style,
      "--media-ratio": media && media.w / media.h,
    };
    return (
      <span
        className={cn(
          shadowBorderStyles,
          wrapperStyles,
          media && "snap-media",
          className,
        )}
        style={wrapperStyle}
        ref={ref}
        {...rest}
      >
        {children}
      </span>
    );
  }

  if (children === undefined || children === null) {
    console.error("Border must have a child");
    throw new Error("Border must have a child");
  }

  if (
    typeof children === "string" ||
    typeof children === "number" ||
    typeof children === "boolean" ||
    Array.isArray(children)
  ) {
    console.error("Border's child must be a single React element");
    throw new Error("Border's child must be a single React element");
  }

  const child = Children.only(children) as React.ReactElement;
  const shouldWrap =
    VOID_ELEMENTS.includes(child.type as string) ||
    MANUALLY_ADDED_ELEMENTS_THAT_BEHAVE_LIKE_VOID.includes(
      child.type as string,
    );
  const isValid = isValidElement(child);
  if (!isValid)
    throw new Error(
      `Border's child must be a valid react element, got ${typeof child}`,
    );

  if (!asWrapper && shouldWrap) {
    console.warn(
      "Border's child is a void element, you should use the `asWrapper` prop to render a helper div",
    );

    if (asWrapper === undefined && shouldWrap) {
      console.warn(
        "Automatically wrapping void element in a helper div, if you want to avoid this behavior, set the `asWrapper` prop explicitly",
      );
      return (
        <span
          className={cn(shadowBorderStyles, wrapperStyles, className)}
          style={style}
          ref={ref}
          {...rest}
        >
          {children}
        </span>
      );
    }
  }

  return (
    <Role.span
      className={cn(shadowBorderStyles, className)}
      style={style}
      ref={ref}
      {...rest}
      render={child}
    />
  );
}
