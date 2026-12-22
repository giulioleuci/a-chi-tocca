import { SegmentedControl } from "@/components/native";
import type { GroupingMode } from "@/lib/domain/types";
import { useTranslation } from "@/lib/i18n";
import { setGroupingMode, useSelected } from "@/lib/store";

/** One list per class and subject, or one per class. */
export function GroupingSwitch() {
  const { t } = useTranslation();
  const value = useSelected((state) => state.settings.groupingMode);
  return (
    <SegmentedControl<GroupingMode>
      options={[
        { label: t("grouping.classSubject"), value: "classSubject" },
        { label: t("grouping.classOnly"), value: "classOnly" },
      ]}
      value={value}
      onChange={setGroupingMode}
    />
  );
}
