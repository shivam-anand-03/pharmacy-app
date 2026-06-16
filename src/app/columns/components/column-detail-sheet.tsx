import { Building2, Trash2, Loader2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FIELD_GROUPS } from "../fields";
import { formatValue } from "../types";
import type { ColumnRow } from "../types";

interface ColumnDetailSheetProps {
  column: ColumnRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: (column: ColumnRow) => void;
  isDeleting: boolean;
}

const ColumnDetailSheet = ({
  column,
  open,
  onOpenChange,
  onDelete,
  isDeleting,
}: ColumnDetailSheetProps) => {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {column && (
          <>
            <SheetHeader className="border-b">
              <SheetTitle className="pr-8 text-lg">{column.name}</SheetTitle>
              <SheetDescription className="flex items-center gap-1.5">
                <Building2 size={14} />
                {column.manufacturer}
              </SheetDescription>
              <div className="mt-1 flex flex-wrap gap-2">
                <Badge variant="secondary">{column.phase}</Badge>
                {column.usp && <Badge variant="outline">USP {column.usp}</Badge>}
                {column.endcapped && <Badge variant="outline">Endcapped</Badge>}
              </div>
            </SheetHeader>

            <div className="space-y-6 px-4 pb-4">
              {FIELD_GROUPS.map((group) => (
                <section key={group.title}>
                  <h3 className="text-muted-foreground mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
                    <group.icon size={14} className="text-primary" />
                    {group.title}
                  </h3>
                  <dl className="divide-y divide-border/60 rounded-lg border">
                    {group.fields.map((field) => (
                      <div
                        key={field.key}
                        className="flex items-center justify-between gap-4 px-3 py-2"
                      >
                        <dt className="text-muted-foreground text-xs">
                          {field.label}
                        </dt>
                        <dd className="text-right font-mono text-sm font-medium">
                          {formatValue(
                            column[field.key as keyof ColumnRow],
                            field.unit,
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}

              <Button
                variant="outline"
                className="text-destructive hover:bg-destructive/10 w-full"
                onClick={() => onDelete(column)}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Trash2 size={16} />
                )}
                Remove column
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default ColumnDetailSheet;
