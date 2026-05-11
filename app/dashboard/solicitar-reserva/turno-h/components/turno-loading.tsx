import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

export function TurnoLoading() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Card className="w-full max-w-lg border-0 shadow-lg bg-card">
        <CardContent className="py-16 flex flex-col items-center gap-4">
          <Spinner className="text-primary size-8" />
          <p className="text-muted-foreground font-medium">
            Verificando solicitud...
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
