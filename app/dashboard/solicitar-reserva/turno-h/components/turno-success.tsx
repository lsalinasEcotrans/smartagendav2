import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, CalendarCheck } from "lucide-react";

interface TurnoSuccessProps {
  viernesActual: string;
}

export function TurnoSuccess({ viernesActual }: TurnoSuccessProps) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-lg border-0 shadow-lg overflow-hidden">
        <div className="h-1.5 bg-success w-full" />
        <CardContent className="pt-8 pb-8 px-6 md:px-8 space-y-6">
          <div className="flex flex-col items-center text-center gap-4">
            <div className="rounded-full bg-success/10 p-4">
              <CheckCircle2 className="size-10 text-success" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold text-foreground text-balance">
                {"Gracias por validar su viaje"}
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Su solicitud fue registrada correctamente.
              </p>
            </div>
            <Badge className="bg-success/10 text-success border-success/20 hover:bg-success/10">
              Confirmado
            </Badge>
          </div>

          <Separator />

          <div className="flex items-start gap-3 rounded-lg bg-muted/60 p-4">
            <CalendarCheck className="size-5 text-accent mt-0.5 shrink-0" />
            <p className="text-sm text-muted-foreground leading-relaxed">
              Su servicio sera creado al tener las respuestas de los demas
              pasajeros de su grupo, o a mas tardar el{" "}
              <span className="font-semibold text-foreground">
                viernes {viernesActual}
              </span>{" "}
              como fecha de corte.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
