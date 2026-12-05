import type { VisualMoment } from "@/lib/visual-template-moments";
import { BiographyTemplate } from "./visual-templates/biography-template";
import RegionalMapTemplate from "./visual-templates/regional-map-template";

type VisualTemplateRendererProps = {
  moment: VisualMoment;
  currentTime: number;
  onSeek: (time: number) => void;
};

/** Select the authored template for a visual moment. */
export function VisualTemplateRenderer({
  moment,
  currentTime,
  onSeek,
}: VisualTemplateRendererProps) {
  switch (moment.templateId) {
    case "biography":
      return (
        <BiographyTemplate
          moment={moment}
          currentTime={currentTime}
          onSeek={onSeek}
        />
      );
    case "regional-map":
      return (
        <RegionalMapTemplate
          moment={moment}
          currentTime={currentTime}
          onSeek={onSeek}
        />
      );
    default:
      return (
        <div role="status" aria-live="polite">
          This visual template is not supported.
        </div>
      );
  }
}
