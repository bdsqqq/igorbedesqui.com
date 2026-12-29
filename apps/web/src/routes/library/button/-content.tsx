import Band from "@/components/Band";
import Container from "@/components/Container";
import { MDX } from "@/components/MDX";
import { Stage } from "@/components/Stage";
import {
  buttonPermutations,
  Button,
  ButtonGroup,
} from "~/routes/library/button/-button";
import { grid, subGrid } from "@/components/ui/Grid";
import { UnstyledLink } from "@/components/ui/primitives";
import { cn } from "@/lib/styling";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CodeIcon,
  TextAlignCenterIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon,
} from "@radix-ui/react-icons";
import {
  CheckboxProvider,
  Composite,
  CompositeItem,
  CompositeProvider,
  useCheckboxContext,
  useStoreState,
} from "@ariakit/react";
import { isValidElement } from "react";
import jsxToString from "react-element-to-jsx-string";

export function ButtonPageContent({ source }: { source: string }) {
  return (
    <Container backable backAnchor="library">
      <Band gridless id="">
        <div className={cn(grid(), "gap-y-6")}>
          <div
            className={
              "col-start-1 col-end-5 md:col-start-2 md:col-end-8 lg:col-start-2 lg:col-end-9"
            }
          >
            <ButtonContent />
          </div>

          <section className="col-start-1 col-end-5 snap-h-6 pt-3 md:col-start-2 md:col-end-8 lg:col-start-3 lg:col-end-15">
            <ButtonPermutations />
            <div className="mt-5 grid grid-cols-2 justify-items-start gap-x-6 gap-y-4 text-base/8 md:mt-8 lg:grid-cols-4">
              <Button
                loading
                icon={{
                  left: <ArrowLeftIcon />,
                  right: <ArrowRightIcon />,
                }}
              />
              <Button loading icon={<CodeIcon />} />
              <Button
                loading
                icon={{
                  left: <ArrowLeftIcon />,
                }}
              />
              <Button
                loading
                icon={{
                  right: <ArrowRightIcon />,
                }}
              />
              <Button
                icon={{
                  left: <ArrowLeftIcon />,
                  right: <ArrowRightIcon />,
                }}
              />
              <Button icon={<CodeIcon />} />
              <Button
                icon={{
                  left: <ArrowLeftIcon />,
                }}
              />
              <Button
                icon={{
                  right: <ArrowRightIcon />,
                }}
              />

              <Button
                icon={{
                  left: <ArrowLeftIcon />,
                  right: <ArrowRightIcon />,
                }}
              >
                Hej
              </Button>
              <Button icon={<CodeIcon />}>Hej</Button>
              <Button
                icon={{
                  left: <ArrowLeftIcon />,
                }}
              >
                Hej
              </Button>
              <Button
                icon={{
                  right: <ArrowRightIcon />,
                }}
              >
                Hej
              </Button>

              <Button
                loading
                icon={{
                  left: <ArrowLeftIcon />,
                  right: <ArrowRightIcon />,
                }}
              >
                Hej
              </Button>
              <Button loading icon={<CodeIcon />}>
                Hej
              </Button>
              <Button
                loading
                icon={{
                  left: <ArrowLeftIcon />,
                }}
              >
                Hej
              </Button>
              <Button
                loading
                icon={{
                  right: <ArrowRightIcon />,
                }}
              >
                Hej
              </Button>
            </div>
          </section>

          <section
            className={
              "prose col-start-1 col-end-5 md:col-start-1 md:col-end-9 lg:col-start-3 lg:col-end-15"
            }
          >
            <MDX>
              {`
\`\`\`jsx
${source}
\`\`\``.trim()}
            </MDX>
          </section>

          <section
            className={cn(
              "prose flex flex-col gap-6",
              "col-start-1 col-end-5 md:col-start-1 md:col-end-9 lg:col-start-3 lg:col-end-15",
            )}
          >
            {usages.map((usage) => {
              const formattedUsage = jsxToString(usage.code, {
                filterProps: ["data-display-name"],
                displayName(element) {
                  if (!isValidElement(element)) return "";
                  return (
                    (element as { props: { "data-display-name"?: string } })
                      ?.props?.["data-display-name"] ?? ""
                  );
                },
              }).replace(/ /g, " "); // replace spaces with non-breaking spaces, otherwise they'll be collapsed and indentation will break
              // to debug the string, use:
              // .replace(/ /g, "·") // Regular space
              // .replace(/\t/g, "→") // Tab
              // .replace(/\n/g, "↵") // Line feed
              // .replace(/\r/g, "←") // Carriage return
              // .replace(/\f/g, "♦") // Form feed
              // .replace(/\v/g, "↕") // Vertical tab
              // .replace(/\u00A0/g, "°"); // Non-breaking space

              return (
                <div key={`${usage.title}-usage-fragment`}>
                  <header className="type-stack">
                    <MDX>
                      {`
                    ### ${usage.title}

                    ${usage.description ? usage.description : ""}
                    `}
                    </MDX>
                  </header>
                  <div
                    className={cn(
                      subGrid({
                        lg: 12,
                        md: 8,
                        sm: 4,
                      })({ mode: "narrow" }),
                    )}
                  >
                    <div className="col-start-1 col-end-5 snap-h-6 md:col-start-1 md:col-end-5 lg:col-start-1 lg:col-end-8">
                      <MDX>
                        {`
                    \`\`\` jsx
                    ${formattedUsage}
                    \`\`\`
                    `}
                      </MDX>
                    </div>
                    <div
                      className={cn(
                        "col-start-1 col-end-5 md:col-start-5 md:col-end-9 lg:col-start-8 lg:col-end-13",
                        "grid place-items-start text-base/8 pt-5 pb-5 md:pt-2 md:pb-0",
                      )}
                    >
                      {usage.code}
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      </Band>
    </Container>
  );
}

function ButtonContent() {
  return (
    <section className="prose type-stack">
      <MDX>
        {`
# The last Button primitive

A \`Button\` is usually the first component you'll create, and the one your users will interact with the most. Given it's importance, I find it important to use a primitive with good defaults and a few extra details.
`}
      </MDX>
    </section>
  );
}

function AlignmentToggle({
  value,
  icon,
  className,
}: {
  value: string;
  icon: React.ReactNode;
  className?: string;
  "data-display-name"?: string;
}) {
  const store = useCheckboxContext();
  const selected = useStoreState(store, (state) => state?.value === value);

  return (
    <CompositeItem
      className={className}
      render={
        <Button
          aria-pressed={selected}
          aria-label={`Align ${value}`}
          icon={icon}
          onClick={() => store?.setValue(selected ? false : value)}
        />
      }
    />
  );
}

const usages = [
  {
    title: "As a button",
    code: <Button data-display-name="Button">Run</Button>,
  },
  {
    title: "As a link",
    code: (
      <Button
        data-display-name="Button"
        render={
          <UnstyledLink data-display-name="UnstyledLink" href="#as-a-link" />
        }
      >
        Navigate
      </Button>
    ),
  },
  {
    title: "As part of a toggle group",
    description:
      "By composing primitives, you can extend behaviour. For example, a group of toggle buttons where only one can be active simultaneously.",
    code: (
      <CompositeProvider
        data-display-name="CompositeProvider"
        orientation="horizontal"
        focusLoop
      >
        <CheckboxProvider
          data-display-name="CheckboxProvider"
          defaultValue="left"
        >
          <Composite
            data-display-name="Composite"
            role="group"
            aria-label="Text alignment"
            render={<ButtonGroup data-display-name="ButtonGroup" />}
          >
            <AlignmentToggle
              data-display-name="AlignmentToggle"
              value="left"
              icon={<TextAlignLeftIcon data-display-name="TextAlignLeftIcon" />}
            />
            <AlignmentToggle
              data-display-name="AlignmentToggle"
              value="center"
              icon={
                <TextAlignCenterIcon data-display-name="TextAlignCenterIcon" />
              }
            />
            <AlignmentToggle
              data-display-name="AlignmentToggle"
              value="right"
              icon={
                <TextAlignRightIcon data-display-name="TextAlignRightIcon" />
              }
            />
          </Composite>
        </CheckboxProvider>
      </CompositeProvider>
    ),
  },
];

const ButtonPermutations = () => {
  return (
    <div className="flex min-w-0 flex-col gap-6 lg:flex-row lg:items-center lg:gap-12">
      <div className="peek min-w-0 lg:mr-0">
        <pre className="ak-layer ak-layer-5 ak-frame ak-frame-card/peek overflow-x-auto text-sm">
          <code className="block pad-rows">
            {JSON.stringify(buttonPermutations, null, 2)}
          </code>
        </pre>
      </div>
      <div className="relative flex max-w-72 flex-wrap gap-x-3 gap-y-6 pt-3 lg:pt-0">
        <ArrowRightIcon className="absolute -top-5 left-0 size-4 rotate-90 lg:top-1/2 lg:-left-8 lg:-translate-y-1/2 lg:rotate-0" />
        {buttonPermutations &&
          buttonPermutations.map((permutation) => (
            <Stage
              key={`${Object.values(permutation).join(" ")}`}
              title={`${Object.values(permutation).join(" ")}`}
            >
              <Button {...permutation} className="leading-8">
                Hej do
              </Button>
            </Stage>
          ))}
      </div>
    </div>
  );
};
