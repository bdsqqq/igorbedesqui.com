import type { HTMLProps } from "react";
import { createElement } from "react";
import { highlight } from "sugar-high";
import { cn } from "@/lib/styling";
import remarkGfm from "remark-gfm";

import { evaluateSync } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";

function Table({
  data,
}: {
  data: {
    headers: string[];
    rows: string[][];
  };
}) {
  let headers = data.headers.map((header, index) => (
    <th key={index}>{header}</th>
  ));
  let rows = data.rows.map((row, index) => (
    <tr key={index}>
      {row.map((cell, cellIndex) => (
        <td key={cellIndex}>{cell}</td>
      ))}
    </tr>
  ));

  return (
    <div className="overflow-x-auto">
      <table className="w-full [&_th]:px-2 [&_th]:py-1 [&_td]:px-2 [&_td]:py-1 [&_tbody_tr]:border-t [&_tbody_tr]:border-(--ak-edge) [&_th]:text-start">
        <thead>
          <tr>{headers}</tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}

function Code({
  children,
  className,
  ...props
}: Omit<HTMLProps<HTMLElement>, "children"> & {
  children: string;
}) {
  const codeHTML = highlight(children);
  return (
    <code
      className={cn(
        "syntax-code font-mono [&:not(pre_*)]:leading-none [&:not(pre_*)]:ak-layer [&:not(pre_*)]:ak-layer-5 [&:not(pre_*)]:ak-frame [&:not(pre_*)]:ak-frame-ring [&:not(pre_*)]:ak-frame-field/0",
        className,
      )}
      {...props}
    >
      <span
        className="[:not(pre)>code>&]:px-1"
        dangerouslySetInnerHTML={{ __html: codeHTML }}
      />
    </code>
  );
}

function slugify(str: string) {
  return str
    .toString()
    .toLowerCase()
    .trim() // Remove whitespace from both ends of a string
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/&/g, "-and-") // Replace & with 'and'
    .replace(/[^\w\-]+/g, "") // Remove all non-word characters except for -
    .replace(/\-\-+/g, "-"); // Replace multiple - with single -
}

function createHeading(level: 1 | 2 | 3 | 4 | 5 | 6) {
  const HeadingComponent = ({ children }: { children: string }) => {
    let slug = slugify(children);
    return createElement(`h${level}`, { id: slug }, [
      createElement(
        "a",
        {
          href: `#${slug}`,
          key: `link-${slug}`,
          className: cn("anchor"),
        },
        children,
      ),
    ]);
  };
  HeadingComponent.displayName = `H${level}`;
  return HeadingComponent;
}

const defaultComponents = {
  h1: createHeading(1),
  h2: createHeading(2),
  h3: createHeading(3),
  h4: createHeading(4),
  h5: createHeading(5),
  h6: createHeading(6),
  strong: (props: HTMLProps<HTMLElement>) => (
    <strong className="font-bold ink-strong" {...props} />
  ),
  pre: ({ children, className, ...passthrough }: HTMLProps<HTMLPreElement>) => (
    <pre
      className={cn(
        "ak-layer ak-layer-5 ak-frame ak-frame-card/peek relative peek peek-rows overflow-x-auto text-sm",
        className,
      )}
      {...passthrough}
    >
      {children}
    </pre>
  ),
  img: (props: HTMLProps<HTMLImageElement>) => (
    // eslint-disable-next-line jsx-a11y/alt-text
    <img className="ak-frame ak-frame-card/0 peek" {...props} />
  ),
  a: (props: HTMLProps<HTMLAnchorElement>) => <a {...props} />,
  code: Code,
  Table,
  // LiveCode,
};

export function MDX({
  children,
  components: propComponents,
  ...passthrough
}: { children: string } & {
  components?: Record<string, React.ComponentType<any>>;
}) {
  const { default: MDXContent } = evaluateSync(children, {
    ...runtime,
    remarkPlugins: [remarkGfm],
    baseUrl: import.meta.url,
  });

  return (
    <MDXContent
      components={{ ...defaultComponents, ...(propComponents || {}) }}
      {...passthrough}
    />
  );
}
