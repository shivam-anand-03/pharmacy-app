import { Search, Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

export interface ColumnFilters {
  search: string;
  manufacturer: string;
  phase: string;
}

interface ColumnsToolbarProps {
  filters: ColumnFilters;
  onChange: (filters: ColumnFilters) => void;
  manufacturers: string[];
  phases: string[];
  onAdd: () => void;
}

const ALL = "all";

const ColumnsToolbar = ({
  filters,
  onChange,
  manufacturers,
  phases,
  onAdd,
}: ColumnsToolbarProps) => {
  const set = (patch: Partial<ColumnFilters>) =>
    onChange({ ...filters, ...patch });

  const hasFilters =
    filters.search !== "" ||
    filters.manufacturer !== ALL ||
    filters.phase !== ALL;

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
      <div className="relative flex-1">
        <Search
          size={18}
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
        />
        <Input
          value={filters.search}
          onChange={(e) => set({ search: e.target.value })}
          placeholder="Search by name or manufacturer…"
          className="h-10 pl-10"
        />
      </div>

      <div className="flex items-center gap-2">
        <NativeSelect
          value={filters.manufacturer}
          onChange={(e) => set({ manufacturer: e.target.value })}
          className="w-44"
          aria-label="Filter by manufacturer"
        >
          <NativeSelectOption value={ALL}>All manufacturers</NativeSelectOption>
          {manufacturers.map((m) => (
            <NativeSelectOption key={m} value={m}>
              {m}
            </NativeSelectOption>
          ))}
        </NativeSelect>

        <NativeSelect
          value={filters.phase}
          onChange={(e) => set({ phase: e.target.value })}
          className="w-36"
          aria-label="Filter by phase"
        >
          <NativeSelectOption value={ALL}>All phases</NativeSelectOption>
          {phases.map((p) => (
            <NativeSelectOption key={p} value={p}>
              {p}
            </NativeSelectOption>
          ))}
        </NativeSelect>

        {hasFilters && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() =>
              onChange({ search: "", manufacturer: ALL, phase: ALL })
            }
            aria-label="Clear filters"
          >
            <X size={16} />
          </Button>
        )}

        <Button onClick={onAdd} className="h-10 shrink-0">
          <Plus size={16} />
          Add column
        </Button>
      </div>
    </div>
  );
};

export { ALL };
export default ColumnsToolbar;
