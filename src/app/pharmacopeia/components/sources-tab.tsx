import { FileSearch } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { SearchSource } from "../types";

const fileName = (path: string) => path.split("/").pop() ?? path;

const SourcesTab = ({ sources }: { sources: SearchSource[] }) => {
  if (!sources?.length) {
    return (
      <Card>
        <CardContent className="text-muted-foreground py-10 text-center text-sm">
          No retrieved sources — this method was generated from chemical first
          principles.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-muted-foreground text-sm">
        {sources.length} retrieved monograph passage{sources.length > 1 ? "s" : ""},
        ranked by relevance.
      </p>
      {sources.map((source, i) => (
        <Card key={source.id} size="sm">
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <FileSearch size={15} className="text-primary shrink-0" />
                <span className="truncate">{fileName(source.source)}</span>
              </div>
              <Badge variant="secondary" className="shrink-0 font-mono text-[11px]">
                {(source.score * 100).toFixed(1)}%
              </Badge>
            </div>
            <p className="text-muted-foreground line-clamp-6 text-xs whitespace-pre-wrap">
              {source.text}
            </p>
            <p className="text-muted-foreground/70 truncate text-[10px]">
              #{i + 1} · {source.source}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default SourcesTab;
