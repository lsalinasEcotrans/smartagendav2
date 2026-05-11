import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { AlertCircle, Phone, Mail } from "lucide-react";

export function TurnoExisting() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-lg border-0 shadow-lg overflow-hidden">
        <div className="h-1.5 bg-warning w-full" />
        <CardContent className="pt-8 pb-8 px-6 md:px-8 space-y-6">
          <div className="flex flex-col items-center text-center gap-4">
            <div className="rounded-full bg-warning/10 p-4">
              <AlertCircle className="size-10 text-warning" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold text-foreground text-balance">
                Solicitud ya enviada
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed max-w-sm">
                Ya tienes una solicitud de turno registrada para esta semana.
                Para modificarla, comunicate con nuestro equipo de atencion.
              </p>
            </div>
            <Badge className="bg-warning/10 text-warning-foreground border-warning/20 hover:bg-warning/10">
              Pendiente de cambio
            </Badge>
          </div>

          <Separator />

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Canales de contacto
            </p>
            <div className="flex flex-col gap-2">
              <a
                href="tel:+56227132000"
                className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-foreground hover:bg-muted transition-colors"
              >
                <Phone className="size-4 text-primary shrink-0" />
                <span>Call Center: +56 2 2713 2000</span>
              </a>
              <a
                href="mailto:angloamerican@ecotranschile.cl"
                className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-foreground hover:bg-muted transition-colors"
              >
                <Mail className="size-4 text-primary shrink-0" />
                <span>angloamerican@ecotranschile.cl</span>
              </a>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
