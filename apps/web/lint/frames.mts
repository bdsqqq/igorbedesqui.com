import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import {
  definePlugin,
  defineRule,
  type Context,
  type ESTree,
} from "oxlint/plugins";

/** plain utilities for things ak-frame owns, and what to use instead. */
const PADDING_AND_BORDERS: readonly [pattern: RegExp, instead: string][] = [
  [
    /^(p[xytrblse]?-|\[padding)/,
    "ak-frame-p-* or ak-frame-<radius>/<padding>, and pad the content inside if it is uneven",
  ],
  [
    /^border(-[xytrblse])?(-\d+|-\[.+\])?$|^\[border(-[a-z]+)*(-width)?:/,
    "ak-frame-border",
  ],
  [/^ring(-\d+|-\[.+\])?$/, "ak-frame-ring"],
];
const MARGINS = /^(-?m[xytrblse]?-|\[margin)/;
const ROUNDED = /^(rounded(-|$)|\[border[a-z-]*-radius:)/;
const STYLE_PROPERTY = /^(padding|margin|border\w*Width$|border$)/;
const FRAME = /^-?ak-frame(-|$)/;
const CLASS_CALL = /^(cn|clsx|twMerge)$|cva/i;
const ROOT = resolve(import.meta.dirname, "..");
/** the aliases from tsconfig.json. */
const ALIASES = [
  ["~/", "src/"],
  ["@/components/", "components/"],
  ["@/ui/", "components/ui/"],
  ["@/lib/", "lib/"],
  ["@/providers/", "src/providers/"],
] as const;

/** splits "md:[&>a]:px-2!" into "md", "[&>a]" and "px-2". */
function parse(token: string) {
  const variants: string[] = [];
  let depth = 0;
  let part = "";
  for (const char of token) {
    if (char === "[" || char === "(") depth++;
    if (char === "]" || char === ")") depth--;
    if (char === ":" && depth === 0) {
      variants.push(part);
      part = "";
    } else part += char;
  }
  return {
    /** the child or pseudo-element it styles, or "" for the element itself. */
    target: variants.filter(isElsewhere).join(":"),
    utility: part.replace(/^!|!$/g, ""),
  };
}

const isElsewhere = (variant: string) =>
  /^(\*{1,2}|before|after|placeholder|marker|file|selection|backdrop)$/.test(
    variant,
  ) || /&[^\]]*[\s_>+~]/.test(variant.replace(/\([^()]*\)/g, ""));

const isClassCall = (node: ESTree.Node): node is ESTree.CallExpression =>
  node.type === "CallExpression" &&
  node.callee.type === "Identifier" &&
  CLASS_CALL.test(node.callee.name);

const isClassAttribute = (node: ESTree.Node): node is ESTree.JSXAttribute =>
  node.type === "JSXAttribute" &&
  node.name.type === "JSXIdentifier" &&
  /className$/i.test(node.name.name);

const isCallee = (node: ESTree.Node) =>
  node.parent?.type === "CallExpression" && node.parent.callee === node;

const isInsideClassList = (node: ESTree.Node) => {
  for (let up = node.parent; up; up = up.parent) {
    if (isClassAttribute(up) || isClassCall(up)) return true;
    if (up.type === "JSXElement") return false;
  }
  return false;
};

function findDefinition(context: Context, at: ESTree.Node, name: string) {
  let scope: ReturnType<Context["sourceCode"]["getScope"]> | null =
    context.sourceCode.getScope(at);
  while (scope && !scope.set.has(name)) scope = scope.upper;
  return scope?.set.get(name)?.defs[0];
}

function findModule(from: string, source: string) {
  const alias = ALIASES.find(([prefix]) => source.startsWith(prefix));
  if (!alias && !source.startsWith(".")) return;
  const path = alias
    ? resolve(ROOT, alias[1], source.slice(alias[0].length))
    : resolve(dirname(from), source);
  return ["", ".tsx", ".ts", "/index.tsx", "/index.ts"]
    .map((suffix) => path + suffix)
    .find((file) => existsSync(file) && statSync(file).isFile());
}

const drawing = new Map<string, boolean>();
/** whether what a file exports is a frame: it says ak-frame, or passes its
    props or className to something of ours that does. */
function drawsFrame(file: string): boolean {
  const known = drawing.get(file);
  if (known !== undefined) return known;
  drawing.set(file, false);
  const text = /\.tsx?$/.test(file) ? readFileSync(file, "utf8") : "";
  const draws =
    /\bak-frame\b/.test(text) ||
    [...text.matchAll(/\bimport ([^;]+?) from "([^"]+)"/g)].some(
      ([, names = "", source = ""]) => {
        const isPassedOn = names
          .split(/[^\w$]+/)
          .filter(Boolean)
          .some((name) =>
            new RegExp(
              `<${name}\\b[^<]*\\{\\.\\.\\.(props|rest|passthrough)\\}|\\bcn\\([^)]*\\b${name}\\b`,
            ).test(text),
          );
        const imported = isPassedOn && findModule(file, source);
        return imported ? drawsFrame(imported) : false;
      },
    );
  drawing.set(file, draws);
  return draws;
}

/** a lint sees one file at a time, so follow the import to find out. */
function isImportedFrame(context: Context, at: ESTree.Node, name: string) {
  const definition = findDefinition(context, at, name);
  if (definition?.type !== "ImportBinding") return false;
  const statement = definition.parent;
  if (statement?.type !== "ImportDeclaration") return false;
  const file = findModule(context.filename, statement.source.value);
  return file !== undefined && drawsFrame(file);
}

type ClassList = {
  strings: { node: ESTree.Node; text: string }[];
  /** includes classes from another file that draws frames. */
  hasImportedFrame: boolean;
};

/** every string that can end up in one element's class list. */
function collect(context: Context, root: ESTree.Node): ClassList {
  const list: ClassList = { strings: [], hasImportedFrame: false };
  const seen = new Set<ESTree.Node>();

  const visit = (node: ESTree.Node | null | undefined): void => {
    if (!node || seen.has(node)) return;
    seen.add(node);
    switch (node.type) {
      case "Literal":
        if (typeof node.value === "string")
          list.strings.push({ node, text: node.value });
        return;
      case "TemplateLiteral":
        for (const quasi of node.quasis)
          list.strings.push({ node: quasi, text: quasi.value.raw });
        return node.expressions.forEach(visit);
      case "JSXExpressionContainer":
      case "TSAsExpression":
      case "TSSatisfiesExpression":
        return visit(node.expression);
      case "ConditionalExpression":
        visit(node.consequent);
        return visit(node.alternate);
      case "LogicalExpression":
      case "BinaryExpression":
        visit(node.left);
        return visit(node.right);
      case "ArrayExpression":
        return node.elements.forEach(visit);
      case "ObjectExpression":
        return node.properties.forEach(visit);
      case "Property":
        return visit(node.value);
      case "CallExpression":
        visit(node.callee);
        if (isClassCall(node)) node.arguments.forEach(visit);
        return;
      case "Identifier": {
        const definition = findDefinition(context, node, node.name);
        if (definition?.node.type === "VariableDeclarator")
          visit(definition.node.init);
        else if (definition && !isCallee(node))
          list.hasImportedFrame ||= isImportedFrame(context, node, node.name);
        return;
      }
    }
  };
  visit(root);
  return list;
}

const frames = defineRule({
  create(context) {
    const reported = new Set<string>();
    const report = (node: ESTree.Node, name: string, instead: string) => {
      const key = `${node.range[0]}:${name}`;
      if (reported.has(key)) return;
      reported.add(key);
      context.report({
        node,
        message: `ariakit can't see "${name}", so corners nested in this one stop being concentric. use ${instead}.`,
      });
    };

    const check = (root: ESTree.Node, isFrameComponent = false) => {
      const { strings, hasImportedFrame } = collect(context, root);
      const tokens = strings.flatMap(({ node, text }) =>
        text
          .split(/\s+/)
          .filter(Boolean)
          .map((name) => ({ node, name, ...parse(name) })),
      );
      const framed = new Set(
        tokens
          .filter(({ utility }) => FRAME.test(utility))
          .map(({ target }) => target),
      );
      for (const { node, name, target, utility } of tokens) {
        if (ROUNDED.test(utility))
          report(node, name, "ak-frame-<radius> or ak-frame-rounded-*");
        const isFrame = framed.has(target);
        if (isFrame && MARGINS.test(utility))
          report(node, name, "ak-frame-m-*, peek, or a gap on the parent");
        if (
          isFrame ||
          (target === "" && (hasImportedFrame || isFrameComponent))
        )
          for (const [pattern, instead] of PADDING_AND_BORDERS)
            if (pattern.test(utility)) report(node, name, instead);
      }
      return framed.has("") || hasImportedFrame || isFrameComponent;
    };

    const checkStyle = (element: ESTree.JSXOpeningElement) => {
      for (const attribute of element.attributes) {
        if (
          attribute.type !== "JSXAttribute" ||
          attribute.name.name !== "style" ||
          attribute.value?.type !== "JSXExpressionContainer" ||
          attribute.value.expression.type !== "ObjectExpression"
        )
          continue;
        for (const property of attribute.value.expression.properties)
          if (
            property.type === "Property" &&
            property.key.type === "Identifier" &&
            STYLE_PROPERTY.test(property.key.name)
          )
            report(property, property.key.name, "the ak-frame-* classes");
      }
    };

    return {
      JSXAttribute(node: ESTree.Node) {
        if (!isClassAttribute(node) || !node.value) return;
        const element = node.parent;
        if (element.type !== "JSXOpeningElement") return;
        const isFrame = check(
          node.value,
          element.name.type === "JSXIdentifier" &&
            /^[A-Z]/.test(element.name.name) &&
            isImportedFrame(context, node, element.name.name),
        );
        if (isFrame) checkStyle(element);
      },
      CallExpression(node: ESTree.Node) {
        if (isClassCall(node) && !isInsideClassList(node)) check(node);
      },
      VariableDeclarator(node: ESTree.Node) {
        if (node.type !== "VariableDeclarator" || !node.init) return;
        if (
          node.init.type === "Literal" ||
          node.init.type === "TemplateLiteral"
        )
          if (/\bak-/.test(context.sourceCode.getText(node.init)))
            check(node.init);
      },
      Property(node: ESTree.Node) {
        if (node.type !== "Property" || node.key.type !== "Identifier") return;
        if (/^border\w*Radius$/.test(node.key.name))
          report(
            node,
            node.key.name,
            "ak-frame-<radius> or ak-frame-rounded-*",
          );
      },
    };
  },
});

export default definePlugin({
  meta: { name: "ak" },
  rules: { frames },
});
