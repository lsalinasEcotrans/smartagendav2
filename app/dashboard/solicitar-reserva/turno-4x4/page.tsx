"use client";

import { useState } from "react";
import { addDays, format, nextFriday } from "date-fns";
import { es } from "date-fns/locale";
import useSWR from "swr";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Clock,
  Info,
  CheckCircle2,
  Phone,
  Mail,
  AlertCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";

import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/spinner";

interface VerificarResponse {
  existe: boolean;
}

function getPasajeroInfo() {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("pasajero_info");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const fetcher = async <T,>(url: string): Promise<T> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Error al verificar");
  return res.json();
};

const SESSION_KEY = "turno4x4_recien_guardado";

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function Turno4x4Page() {
  const router = useRouter();
  const [fechaInicio, setFechaInicio] = useState<Date | undefined>();
  const [horaSubida, setHoraSubida] = useState("");
  const [horaBajada, setHoraBajada] = useState("");
  const [loading, setLoading] = useState(false);
  const [recienGuardado, setRecienGuardado] = useState(false);

  const pasajero = getPasajeroInfo();
  const authId = pasajero?.auth_id;

  const {
    data: verificarData,
    isLoading: verificando,
    mutate,
  } = useSWR<VerificarResponse>(
    authId ? `/api/turno/verificar?auth_id=${authId}&tipo_turno=4x4` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
      onSuccess: (data) => {
        if (data.existe) {
          const flag = sessionStorage.getItem(SESSION_KEY);
          if (flag === "1") {
            setRecienGuardado(true);
            sessionStorage.removeItem(SESSION_KEY);
          }
        }
      },
    },
  );

  const reservaExistente = verificarData?.existe === true;
  const fechaTermino = fechaInicio ? addDays(fechaInicio, 4) : undefined;
  const rangoSeleccionado =
    fechaInicio && fechaTermino
      ? { from: fechaInicio, to: fechaTermino }
      : undefined;

  const viernesActual = format(nextFriday(new Date()), "dd 'de' MMMM yyyy", {
    locale: es,
  });

  const handleGuardar = async () => {
    if (!fechaInicio || !horaSubida || !horaBajada) {
      toast.error("Debes completar fecha y horas");
      return;
    }

    if (!pasajero?.auth_id || !pasajero?.grupo_numero) {
      toast.error("Sesión no válida");
      return;
    }

    const payload = {
      auth_id: pasajero.auth_id,
      grupo_numero: pasajero.grupo_numero,
      tipo_turno: "4x4",
      detalle_json: {
        subida: {
          fechas: {
            inicio: format(fechaInicio, "yyyy-MM-dd"),
          },
          horas: {
            subida: horaSubida,
          },
          tipo: "subida",
        },
        bajada: {
          fechas: {
            termino: format(fechaTermino!, "yyyy-MM-dd"),
          },
          horas: {
            bajada: horaBajada,
          },
          tipo: "bajada",
        },
      },
      user_log: "usuario",
    };

    setLoading(true);

    const request = fetch(`${process.env.NEXT_PUBLIC_API_URL}/tmp-reservas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).then(async (res) => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Error al guardar reserva");
      return data;
    });

    toast.promise(request, {
      loading: "Guardando reserva...",

      success: () => {
        // 👇 dispara tu proceso en Cloud Run (sin bloquear)
        fetch(
          `https://ecotrans-insertanglo-370980788525.europe-west1.run.app/cron/run/${pasajero.auth_id}`,
        ).catch((e) => console.error("Error ejecutando cron:", e));

        setLoading(false);
        sessionStorage.setItem(SESSION_KEY, "1");
        setRecienGuardado(true);
        mutate({ existe: true }, false);

        return "Reserva agendada correctamente";
      },

      error: (err) => {
        setLoading(false);
        return err.message;
      },
    });
  };

  // Loading state
  if (verificando) {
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

  // Success state (just saved)
  if (reservaExistente && recienGuardado) {
    return (
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-6 max-w-2xl mx-auto"
      >
        <motion.div variants={itemVariants} className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/dashboard/solicitar-reserva")}
            className="rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-semibold tracking-tight">Turno 4x4</h1>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="border-success/30 bg-success/5">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-start gap-4">
                <div className="p-2 rounded-full bg-success/20">
                  <CheckCircle2 className="h-6 w-6 text-success" />
                </div>
                <div className="space-y-1">
                  <p className="font-semibold text-lg">
                    ¡Reserva registrada correctamente!
                  </p>
                  <p className="text-muted-foreground">
                    Tu solicitud de turno 4x4 fue guardada exitosamente.
                  </p>
                </div>
              </div>
              <div className="border-t border-border pt-4">
                <div className="flex items-start gap-2 text-sm text-muted-foreground">
                  <CalendarIcon className="h-4 w-4 mt-0.5 shrink-0" />
                  <p>
                    Tu reserva fue agendada exitosamente. Puedes ver el detalle
                    y estado en{" "}
                    <a
                      href="/dashboard/mis-reservas"
                      className="font-semibold text-foreground underline"
                    >
                      Mis Reservas
                    </a>
                    .
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    );
  }

  // Already submitted state
  if (reservaExistente) {
    return (
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-6 max-w-2xl mx-auto"
      >
        <motion.div variants={itemVariants} className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/dashboard/solicitar-reserva")}
            className="rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-semibold tracking-tight">Turno 4x4</h1>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="border-warning/30 bg-warning/5">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-start gap-4">
                <div className="p-2 rounded-full bg-warning/20">
                  <AlertCircle className="h-6 w-6 text-warning" />
                </div>
                <div className="space-y-1">
                  <p className="font-semibold text-lg text-foreground">
                    Solicitud ya enviada
                  </p>
                  <p className="text-muted-foreground">
                    Ya tienes una solicitud de turno 4x4 registrada. Para
                    modificarla, comunícate con nuestro equipo de atención.
                  </p>
                </div>
              </div>
              <div className="border-t border-border pt-4 space-y-3">
                <p className="text-sm font-medium">Canales de contacto:</p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <a
                    href="tel:+56227132000"
                    className="flex items-center gap-2 rounded-lg border bg-secondary/50 px-4 py-3 text-sm hover:bg-secondary transition-colors"
                  >
                    <Phone className="h-4 w-4" />
                    +56 2 2713 2000
                  </a>
                  <a
                    href="mailto:angloamerican@ecotranschile.cl"
                    className="flex items-center gap-2 rounded-lg border bg-secondary/50 px-4 py-3 text-sm hover:bg-secondary transition-colors"
                  >
                    <Mail className="h-4 w-4" />
                    angloamerican@ecotranschile.cl
                  </a>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    );
  }

  // Form state
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.back()}
          className="rounded-full"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Turno 4x4</h1>
          <p className="text-muted-foreground text-sm">
            4 días de trabajo, 4 días de descanso
          </p>
        </div>
      </motion.div>

      {/* Info Card */}
      <motion.div variants={itemVariants} className="max-w-4xl">
        <Card className="border-info/30 bg-info/5">
          <CardContent className="flex items-start gap-3 p-4">
            <Info className="h-5 w-5 text-info mt-0.5 shrink-0" />
            <div className="text-sm">
              <p className="font-medium text-foreground">
                Selecciona tu fecha de inicio
              </p>
              <p className="text-muted-foreground mt-1">
                El rango de 4 días se calculará automáticamente desde la fecha
                seleccionada.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Main Form */}
      <motion.div variants={itemVariants}>
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Calendar */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <CalendarIcon className="h-5 w-5" />
                Selecciona fecha de inicio
              </CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center pb-6">
              <Calendar
                mode="range"
                selected={rangoSeleccionado}
                onSelect={(range) => {
                  if (range?.from) setFechaInicio(range.from);
                }}
                locale={es}
                disabled={(date) => date < new Date()}
                className={cn(
                  "rounded-lg border-0",
                  "**:[[role=gridcell]]:h-11 **:[[role=gridcell]]:w-11",
                  "[&_[role=gridcell]_button]:h-11 [&_[role=gridcell]_button]:w-11",
                )}
              />
            </CardContent>
          </Card>

          {/* Form Fields */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Horarios
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="horaSubida">Hora de subida</Label>
                <Input
                  id="horaSubida"
                  type="time"
                  value={horaSubida}
                  onChange={(e) => setHoraSubida(e.target.value)}
                  className="h-12"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="horaBajada">Hora de bajada</Label>
                <Input
                  id="horaBajada"
                  type="time"
                  value={horaBajada}
                  onChange={(e) => setHoraBajada(e.target.value)}
                  className="h-12"
                />
              </div>

              {/* Summary */}
              <AnimatePresence>
                {fechaInicio && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="rounded-lg border bg-secondary/50 p-4 space-y-3"
                  >
                    <p className="text-sm font-medium">Resumen de tu reserva</p>
                    <div className="grid gap-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Fecha inicio:
                        </span>
                        <span className="font-medium">
                          {format(fechaInicio, "dd 'de' MMMM yyyy", {
                            locale: es,
                          })}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Fecha término:
                        </span>
                        <span className="font-medium">
                          {fechaTermino
                            ? format(fechaTermino, "dd 'de' MMMM yyyy", {
                                locale: es,
                              })
                            : "—"}
                        </span>
                      </div>
                      {horaSubida && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            Hora subida:
                          </span>
                          <span className="font-medium">{horaSubida}</span>
                        </div>
                      )}
                      {horaBajada && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            Hora bajada:
                          </span>
                          <span className="font-medium">{horaBajada}</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <Button
                onClick={handleGuardar}
                disabled={loading || !fechaInicio || !horaSubida || !horaBajada}
                className="w-full h-12"
                size="lg"
              >
                {loading ? "Guardando..." : "Guardar Reserva"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </motion.div>
    </motion.div>
  );
}
