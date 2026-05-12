"use client";

import { useState, useRef } from "react";
import { format, isBefore } from "date-fns";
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
  MapPin,
  Car,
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

type CalendarSection = "origen" | "destino" | null;

export default function Turno4x4Page() {
  const router = useRouter();
  const origenRef = useRef<HTMLDivElement>(null);
  const destinoRef = useRef<HTMLDivElement>(null);
  const resumenRef = useRef<HTMLDivElement>(null);

  // Fechas
  const [fechaOrigen, setFechaOrigen] = useState<Date | undefined>();
  const [fechaDestino, setFechaDestino] = useState<Date | undefined>();

  // Horas
  const [horaSubida, setHoraSubida] = useState("");
  const [horaBajada, setHoraBajada] = useState("");

  // Estados
  const [loading, setLoading] = useState(false);
  const [recienGuardado, setRecienGuardado] = useState(false);
  const [calendarAbierto, setCalendarAbierto] = useState<CalendarSection>(null);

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

  // Scroll a elemento cuando se abre calendar
  const scrollToElement = (ref: React.RefObject<HTMLDivElement | null>) => {
    setTimeout(() => {
      ref.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 100);
  };

  const handleGuardar = async () => {
    // Validaciones
    if (!fechaOrigen || !fechaDestino || !horaSubida || !horaBajada) {
      toast.error("Debes completar todas las fechas y horas");
      return;
    }

    if (!pasajero?.auth_id || !pasajero?.grupo_numero) {
      toast.error("Sesión no válida");
      return;
    }

    // Validar que destino sea después de origen
    if (!isBefore(fechaOrigen, fechaDestino)) {
      toast.error("La fecha de término debe ser posterior a la de inicio");
      return;
    }

    const payload = {
      auth_id: pasajero.auth_id,
      grupo_numero: pasajero.grupo_numero,
      tipo_turno: "4x4",
      detalle_json: {
        subida: {
          fechas: {
            inicio: format(fechaOrigen, "yyyy-MM-dd"),
          },
          horas: {
            subida: horaSubida,
          },
          tipo: "subida",
        },
        bajada: {
          fechas: {
            termino: format(fechaDestino, "yyyy-MM-dd"),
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
                ¿A qué hora el auto debe buscarte?
              </p>
              <p className="text-muted-foreground mt-1">
                Indica la fecha y hora en que el vehículo debe pasar por tu casa
                para la subida, y la fecha y hora en que debe volver a dejarte
                para la bajada.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Main Form - Responsive Grid */}
      <motion.div variants={itemVariants}>
        <div className="grid gap-6 lg:grid-cols-2">
          {/* === SUBIDA === */}
          <div ref={origenRef}>
            <Card className="border-2 border-primary/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Car className="h-5 w-5 text-primary" />
                  Subida
                </CardTitle>
                <p className="text-xs text-muted-foreground font-normal mt-1">
                  ¿Cuándo pasa el auto por ti?
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Botón Calendar Origen */}
                <div className="relative">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCalendarAbierto(
                        calendarAbierto === "origen" ? null : "origen",
                      );
                      scrollToElement(origenRef);
                    }}
                    className="w-full justify-start text-left font-normal h-11"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {fechaOrigen
                      ? format(fechaOrigen, "dd 'de' MMMM yyyy", { locale: es })
                      : "Selecciona fecha"}
                  </Button>

                  {/* Calendar Dropdown Origen */}
                  <AnimatePresence>
                    {calendarAbierto === "origen" && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute z-50 mt-2 w-full bg-background border border-border rounded-lg shadow-lg p-4"
                      >
                        <Calendar
                          mode="single"
                          selected={fechaOrigen}
                          onSelect={(date) => {
                            setFechaOrigen(date);
                            setCalendarAbierto(null);
                          }}
                          locale={es}
                          disabled={(date) => date < new Date()}
                          className="w-full"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Input Hora Subida */}
                <div className="space-y-2">
                  <Label htmlFor="horaSubida" className="text-sm">
                    Hora de subida
                  </Label>
                  <Input
                    id="horaSubida"
                    type="time"
                    value={horaSubida}
                    onChange={(e) => setHoraSubida(e.target.value)}
                    onFocus={() => scrollToElement(origenRef)}
                    className="h-11 text-base"
                  />
                </div>

                {/* Resumen Origen */}
                <AnimatePresence>
                  {fechaOrigen && horaSubida && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="rounded-lg bg-primary/5 p-3 border border-primary/20"
                    >
                      <p className="text-xs font-medium text-primary mb-2">
                        ✓ Subida confirmada
                      </p>
                      <p className="text-sm font-semibold text-foreground">
                        {format(fechaOrigen, "dd 'de' MMMM", { locale: es })} a
                        las {horaSubida}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          </div>

          {/* === BAJADA === */}
          <div ref={destinoRef}>
            <Card className="border-2 border-success/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Car className="h-5 w-5 text-success" />
                  Bajada
                </CardTitle>
                <p className="text-xs text-muted-foreground font-normal mt-1">
                  ¿Cuándo regresa el auto por ti?
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Botón Calendar Destino */}
                <div className="relative">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCalendarAbierto(
                        calendarAbierto === "destino" ? null : "destino",
                      );
                      scrollToElement(destinoRef);
                    }}
                    className="w-full justify-start text-left font-normal h-11"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {fechaDestino
                      ? format(fechaDestino, "dd 'de' MMMM yyyy", {
                          locale: es,
                        })
                      : "Selecciona fecha"}
                  </Button>

                  {/* Calendar Dropdown Destino */}
                  <AnimatePresence>
                    {calendarAbierto === "destino" && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute z-50 mt-2 w-full bg-background border border-border rounded-lg shadow-lg p-4"
                      >
                        <Calendar
                          mode="single"
                          selected={fechaDestino}
                          onSelect={(date) => {
                            setFechaDestino(date);
                            setCalendarAbierto(null);
                          }}
                          locale={es}
                          disabled={(date) =>
                            fechaOrigen
                              ? date <= fechaOrigen
                              : date < new Date()
                          }
                          className="w-full"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Input Hora Bajada */}
                <div className="space-y-2">
                  <Label htmlFor="horaBajada" className="text-sm">
                    Hora de bajada
                  </Label>
                  <Input
                    id="horaBajada"
                    type="time"
                    value={horaBajada}
                    onChange={(e) => setHoraBajada(e.target.value)}
                    onFocus={() => scrollToElement(destinoRef)}
                    className="h-11 text-base"
                  />
                </div>

                {/* Resumen Destino */}
                <AnimatePresence>
                  {fechaDestino && horaBajada && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="rounded-lg bg-success/5 p-3 border border-success/20"
                    >
                      <p className="text-xs font-medium text-success mb-2">
                        ✓ Bajada confirmada
                      </p>
                      <p className="text-sm font-semibold text-foreground">
                        {format(fechaDestino, "dd 'de' MMMM", { locale: es })} a
                        las {horaBajada}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Resumen General (Mobile friendly) */}
        <AnimatePresence>
          {fechaOrigen && fechaDestino && horaSubida && horaBajada && (
            <motion.div
              ref={resumenRef}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mt-6"
            >
              <Card className="border-success/30 bg-success/10 shadow-md">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Car className="h-5 w-5 text-primary" />
                    Resumen de tu reserva
                  </CardTitle>
                  <p className="text-xs text-muted-foreground font-normal mt-2">
                    Horarios en que el auto pasará por ti
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    {/* Subida */}
                    <div className="space-y-2 rounded-lg bg-white dark:bg-slate-100/70 p-3 border border-primary/20">
                      <p className="text-xs text-primary uppercase tracking-wide font-semibold">
                        Subida
                      </p>
                      <p className="text-sm font-semibold text-foreground">
                        {format(fechaOrigen, "dd/MM/yyyy")}
                      </p>
                      <p className="text-xs font-medium text-foreground/80">
                        {horaSubida} hrs
                      </p>
                    </div>

                    {/* Bajada */}
                    <div className="space-y-2 rounded-lg bg-white dark:bg-slate-100/70 p-3 border border-success/20">
                      <p className="text-xs text-success uppercase tracking-wide font-semibold">
                        Bajada
                      </p>
                      <p className="text-sm font-semibold text-foreground">
                        {format(fechaDestino, "dd/MM/yyyy")}
                      </p>
                      <p className="text-xs font-medium text-foreground/80">
                        {horaBajada} hrs
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Button */}
        <div className="mt-6">
          <Button
            onClick={handleGuardar}
            disabled={
              loading ||
              !fechaOrigen ||
              !fechaDestino ||
              !horaSubida ||
              !horaBajada
            }
            className="w-full h-12 text-base"
            size="lg"
          >
            {loading ? "Guardando..." : "Confirmar Reserva"}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
