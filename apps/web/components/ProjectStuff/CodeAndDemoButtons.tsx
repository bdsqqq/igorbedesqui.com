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
    // let the button hang into the gutter.
    <div className="-ml-2 flex h-6 items-center gap-2 text-base">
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
