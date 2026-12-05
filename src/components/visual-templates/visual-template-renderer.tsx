import type { VisualInteractionTarget, VisualMoment } from "@/lib/visual-template-moments";
import { BiographyTemplate } from "./biography-template";
import RegionalMapTemplate from "./regional-map-template";
import { GeneratedVisualTemplate } from "./generated-visual-template";

type VisualTemplateRendererProps = {
  moment: VisualMoment;
  currentTime: number;
  onSelectTarget: (target: VisualInteractionTarget) => void;
  onSeek: (time: number) => void;
};

/** Select the authored template for a visual moment. */
export function VisualTemplateRenderer({
  moment,
  currentTime,
  onSelectTarget,
  onSeek,
}: VisualTemplateRendererProps) {
  switch (moment.templateId) {
    case "biography":
      return (
        <BiographyTemplate
          moment={moment}
          currentTime={currentTime}
          onSelectTarget={onSelectTarget}
        />
      );
    case "regional-map":
      return (
        <RegionalMapTemplate
          moment={moment}
          currentTime={currentTime}
          onSelectTarget={onSelectTarget}
        />
      );
    case "generated-visual":
      return <GeneratedVisualTemplate moment={moment} currentTime={currentTime} onSelectTarget={onSelectTarget} onSeek={onSeek} />;
    default:
      return (
        <div role="status" aria-live="polite">
          This visual template is not supported.
        </div>
      );
  }
}
