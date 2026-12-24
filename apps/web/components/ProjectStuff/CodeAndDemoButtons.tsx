"use client";

// TODO: move this to HeroBand, it's the only place that will use it
const CodeAndDemoButtons = ({
  codeUrl,
  demoUrl,
}: {
  codeUrl?: string;
  demoUrl?: string;
}) => {
  return (
    // -ml-2 and snap-baseline align text to the grid instead of the button container
    <div className="-ml-2 flex gap-2 text-base/8 snap-baseline">
      {codeUrl && (
        <Button
          icon={<GitHubLogoIcon />}
          render={<UnstyledLink href={codeUrl} />}
        >
          <span>code</span>
        </Button>
      )}
      {demoUrl && (
        <Button icon={<ImageIcon />} render={<UnstyledLink href={demoUrl} />}>
          live
        </Button>
      )}
    </div>
  );
};

export default CodeAndDemoButtons;

import { UnstyledLink } from "@/components/ui/primitives";
import { Button } from "~/routes/library/button/-button";
import { GitHubLogoIcon, ImageIcon } from "@radix-ui/react-icons";
