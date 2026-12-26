import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/route-catalog";
import Container from "@/components/Container";
import { ArrowRightIcon, ArrowUpIcon } from "@radix-ui/react-icons";
import { Border } from "@/components/ui/Border";

function StyleCompositionPlayPage() {
  return (
    <Container>
      <div className="page-grid px-3">
        <div className="grid min-h-[round(80vh,2rlh)] place-items-center">
          <div className="flex snap-h-12 flex-col gap-6">
            <div className="flex snap-h-6 items-start gap-4">
              <div className="ak-layer ak-layer-darken-3 ak-frame ak-frame-field/0 px-2 py-6">
                <pre className="w-28">
                  {`<Box />
<Image />`}
                </pre>
              </div>
              <div className="h-4 w-4 text-base">
                <ArrowRightIcon />
              </div>
              <div className="ak-layer ak-layer-lighten-6 ak-frame ak-frame-card/0.5 flex flex-col gap-2">
                <div className="ak-layer ak-layer-6 ak-frame ak-frame-field/0 from-(--ak-layer) to-(--ak-edge) h-20 w-20 bg-gradient-to-br" />
                <div className="ak-frame ak-frame-field/0 h-20 w-20 bg-[url(https://images.unsplash.com/photo-1536311312982-31ed42ebc0f0?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2274&q=30)] bg-contain" />
              </div>
            </div>
            <div className="flex snap-h-6 items-start gap-4">
              <div className="ak-layer ak-layer-darken-3 ak-frame ak-frame-field/0 px-2 py-6">
                <pre className="w-28">
                  {`<Border>
  <Box />
</Border>

<Border>
  <Image />
</Border>
`}
                </pre>
              </div>
              <div className="h-4 w-4 text-base">
                <ArrowRightIcon />
              </div>
              <div className="ak-layer ak-layer-lighten-6 ak-frame ak-frame-card/0.5 flex flex-col gap-2">
                <Border>
                  <div className="ak-layer ak-layer-6 ak-frame ak-frame-field/0 from-(--ak-layer) to-(--ak-edge) box-content h-20 w-20 bg-gradient-to-br" />
                </Border>
                <Border>
                  <div className="ak-frame ak-frame-field/0 box-content h-20 w-20 bg-[url(https://images.unsplash.com/photo-1536311312982-31ed42ebc0f0?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2274&q=30)] bg-contain" />
                </Border>
              </div>
            </div>
            <p className="text-right">
              <span className="inline-flex align-top items-center gap-1">
                Inspect the boxes <ArrowUpIcon />
              </span>
              <br />
              No weird wrappers or helper divs!
            </p>
          </div>
        </div>
      </div>
    </Container>
  );
}

const page = {
  unlisted: true,
  name: "Style composition",
};

export const Route = createFileRoute("/play/style-composition")({
  component: StyleCompositionPlayPage,
  staticData: { page },
  head: () => pageHead(page, "Play"),
});
