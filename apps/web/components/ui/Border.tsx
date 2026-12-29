"use client";

import { mediaRatio, type MediaSize } from "@/lib/media-ratio";
import { cn } from "@/lib/styling";
import { Children, isValidElement, type Ref } from "react";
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

export const shadowBorderStyles =
  "edge-over ak-layer ak-frame [:where(&)]:ak-edge-15";

const wrapperStyles =
  "block ak-layer-lighten-6 max-w-(--media-max,none) [:where(&)]:ak-frame-card/0 [&>img]:ak-frame [&>video]:ak-frame [&>img]:h-auto [&>video]:h-auto";

export type BorderProps = Omit<
  React.ComponentPropsWithRef<"span">,
  "children" | "ref"
> & {
  ref?: Ref<HTMLElement>;
} & (
    | {
        asWrapper: true;
        children: React.ReactNode;
        /** size of the full-width image or video inside; see snap-media.
         *  with a caption, put mediaRatio() on the figure instead. */
        media?: MediaSize;
      }
    | { asWrapper?: false; children: React.ReactElement; media?: never }
  );

/**
 * Adds a single frame edge to a child or its media wrapper.
 *
 * The edge is drawn over the content, so it takes no space and tints with it.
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
    return (
      <span
        className={cn(
          shadowBorderStyles,
          wrapperStyles,
          media && "snap-media",
          className,
        )}
        style={media ? { ...style, ...mediaRatio(media) } : style}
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
