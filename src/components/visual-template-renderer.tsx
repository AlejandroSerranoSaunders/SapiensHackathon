import type { VisualInteractionTarget, VisualMoment } from "@/lib/visual-template-moments";
import { BiographyTemplate } from "./visual-templates/biography-template";
import RegionalMapTemplate from "./visual-templates/regional-map-template";
import { GeneratedVisualTemplate } from "./visual-templates/generated-visual-template";

type VisualTemplateRendererProps = {
  moment: VisualMoment;
  currentTime: number;
  onSelectTarget: (target: VisualInteractionTarget) => void;
};

/** Select the authored template for a visual moment. */
export function VisualTemplateRenderer({
  moment,
  currentTime,
  onSelectTarget,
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
      return <GeneratedVisualTemplate moment={moment} currentTime={currentTime} onSelectTarget={onSelectTarget} />;
    default:
      return (
        <div role="status" aria-live="polite">
          This visual template is not supported.
        </div>
      );
  }
}
