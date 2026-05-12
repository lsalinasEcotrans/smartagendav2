"use client";

import { useEffect, useState, useMemo } from "react";
import useSWR from "swr";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  CalendarCheck,
  Clock,
  CheckCircle2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Hash,
  MapPin,
  ArrowRight,
  LayoutGrid,
  AlertCircle,
  Zap,
  Hourglass,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";
import { cn } from "@/lib/utils";

// ===============================
// TYPES - Soporta ambos tipos de reserva
// ===============================
interface ReservaAdvanced {
  reservationId: number;
  pickupDueTime: string;
  pickup: {
    address: { text: string };
    type: "Pickup";
  };
  destination: {
    address: { text: string };
    type: "Destination";
  };
  name: string;
  status: "Advanced";
  type: "advanced";
  bookingReference?: string;
  booking?: {
    id: number;
    bookingType: string;
  };
}

interface ReservaArchived {
  reservationId: number;
  pickupDueTime: string;
  pickup: {
    address: { text: string };
    type: "Pickup";
  };
  destination: {
    address: { text: string };
    type: "Destination";
  };
  name: string;
  status: "Completed" | "Cancelled" | "NoShow";
  type: "archived";
  archivedBooking?: {
    originalAutoID: number;
    reason: string;
  };
}

type Reserva = ReservaAdvanced | ReservaArchived;

interface ApiResponse {
  ok: boolean;
  auth_id: number;
  contacto: string;
  from: string;
  to: string;
  paginas_procesadas: number;
  total: number;
  reservas_por_tipo: {
    advanced: number;
    archived: number;
  };
  reservas: Reserva[];
}

// ===============================
// CONSTANTS
// ===============================
const ITEMS_PER_PAGE = 10;

const fetcher = (url: string) => fetch(url).then((r) => r.json());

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

// ===============================
// TYPE GUARDS
// ===============================
function isReservaAdvanced(reserva: Reserva): reserva is ReservaAdvanced {
  return reserva.type === "advanced";
}

function isReservaArchived(reserva: Reserva): reserva is ReservaArchived {
  return reserva.type === "archived";
}

// ===============================
// MAPEOS DE ESTADO
// ===============================
const getStatusConfig = (reserva: Reserva) => {
  const baseConfig = {
    pendiente: {
      label: "Pendiente",
      dotColor: "bg-amber-500",
      textColor: "text-amber-400",
      bgColor: "bg-amber-500/10",
      icon: Hourglass,
    },
    completada: {
      label: "Completada",
      dotColor: "bg-emerald-500",
      textColor: "text-emerald-400",
      bgColor: "bg-emerald-500/10",
      icon: CheckCircle2,
    },
    cancelada: {
      label: "Cancelada",
      dotColor: "bg-red-500",
      textColor: "text-red-400",
      bgColor: "bg-red-500/10",
      icon: AlertCircle,
    },
    no_show: {
      label: "No presentado",
      dotColor: "bg-slate-500",
      textColor: "text-slate-400",
      bgColor: "bg-slate-500/10",
      icon: Zap,
    },
  };

  if (isReservaAdvanced(reserva)) {
    // Advanced siempre es pendiente
    return baseConfig.pendiente;
  }

  if (isReservaArchived(reserva)) {
    const archivedStatus = reserva.status.toLowerCase();
    if (archivedStatus === "completed") {
      return baseConfig.completada;
    } else if (archivedStatus === "cancelled") {
      return baseConfig.cancelada;
    } else if (archivedStatus === "noshow") {
      return baseConfig.no_show;
    }
  }

  return baseConfig.pendiente;
};

const getStatusKey = (reserva: Reserva): string => {
  if (isReservaAdvanced(reserva)) {
    return "pendiente";
  }

  if (isReservaArchived(reserva)) {
    const reason = reserva.status.toLowerCase();
    if (reason === "completed") return "completada";
    if (reason === "cancelled") return "cancelada";
    if (reason === "noshow") return "no_show";
  }

  return "pendiente";
};

// ===============================
// STAT CARD
// ===============================
function StatCard({
  value,
  label,
  icon: Icon,
  accentColor,
  delay = 0,
}: {
  value: number;
  label: string;
  icon: React.ElementType;
  accentColor: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
    >
      <Card className="relative overflow-hidden border border-border/50 bg-linear-to-br from-card/80 to-card/40 backdrop-blur-sm hover:border-border transition-colors">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-xl transition-transform hover:scale-110",
                accentColor,
              )}
            >
              <Icon className="h-6 w-6 text-foreground" />
            </div>
            <div>
              <p
                className={cn(
                  "text-3xl font-semibold tracking-tight tabular-nums",
                  accentColor.includes("emerald")
                    ? "text-emerald-400"
                    : accentColor.includes("amber")
                      ? "text-amber-400"
                      : accentColor.includes("red")
                        ? "text-red-400"
                        : "text-blue-400",
                )}
              >
                {value}
              </p>
              <p className="text-sm text-muted-foreground">{label}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ===============================
// TITULO DE SECCION
// ===============================
function SectionTitle({ type }: { type: "advanced" | "archived" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mt-8 mb-4 pt-4 border-t border-border/30"
    >
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-lg",
            type === "advanced" ? "bg-amber-500/20" : "bg-slate-500/20",
          )}
        >
          {type === "advanced" ? (
            <Hourglass className="h-4 w-4 text-amber-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-slate-400" />
          )}
        </div>
        <h3 className="text-lg font-semibold">
          {type === "advanced" ? "Próximas Reservas" : "Historial de Viajes"}
        </h3>
        <span
          className={cn(
            "text-xs px-2.5 py-1 rounded-full font-medium ml-auto",
            type === "advanced"
              ? "bg-emerald-500/20 text-emerald-700 border border-emerald-500/30"
              : "bg-secondary text-muted-foreground border border-border/50",
          )}
        >
          {type === "advanced" ? "Reservas Activas" : "Completadas/Canceladas"}
        </span>
      </div>
      <p className="text-sm text-muted-foreground mt-1">
        {type === "advanced"
          ? "Reservas creadas en Autocab pendientes de realizarse"
          : "Viajes que ya han sido completados o cancelados"}
      </p>
    </motion.div>
  );
}

// ===============================
// BADGE DE TIPO
// ===============================
function TipoBadge({ reserva }: { reserva: Reserva }) {
  if (isReservaAdvanced(reserva)) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-500/20 text-blue-400 text-xs font-semibold">
        <Hourglass className="h-3 w-3" />
        Pendiente
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-500/20 text-slate-400 text-xs font-semibold">
      <CheckCircle2 className="h-3 w-3" />
      Archivada
    </div>
  );
}

// ===============================
// RESERVA CARD - MEJORADA
// ===============================
function ReservaCard({ reserva, index }: { reserva: Reserva; index: number }) {
  const statusConfig = getStatusConfig(reserva);
  const StatusIcon = statusConfig.icon;

  const pickupTime = new Date(reserva.pickupDueTime);
  const isToday = new Date().toDateString() === pickupTime.toDateString();
  const isUpcoming = pickupTime > new Date() && isReservaAdvanced(reserva);

  // Extraer nombre del pasajero
  const pasajeroName = reserva.name.split("/")[0]?.trim() || "Pasajero";

  // ID único de la reserva
  const reservationId = reserva.reservationId;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.03 }}
      layout
    >
      <Card
        className={cn(
          "group relative overflow-hidden border backdrop-blur-sm transition-all duration-200",
          isUpcoming
            ? "bg-linear-to-br from-blue-500/5 to-cyan-500/5 border-blue-500/30 hover:border-blue-500/60"
            : "bg-card/30 border-border/50 hover:border-border/80",
          isToday && "ring-1 ring-amber-500/30",
        )}
      >
        <CardContent className="p-0">
          {/* Badge de hoy */}
          {isToday && (
            <div className="absolute top-0 right-0 px-3 py-1.5 bg-amber-500/20 border-l border-b border-amber-500/50 rounded-bl-lg">
              <span className="text-xs font-semibold text-amber-300">Hoy</span>
            </div>
          )}

          <div className="p-5 space-y-4">
            {/* Header row */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {/* Reservation ID */}
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary/70 border border-border/50">
                  <Hash className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-sm font-mono font-semibold">
                    {reservationId}
                  </span>
                </div>

                {/* Tipo de reserva */}
                <TipoBadge reserva={reserva} />

                {/* Status indicator */}
                <div
                  className={cn(
                    "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg",
                    statusConfig.bgColor,
                  )}
                >
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full",
                      statusConfig.dotColor,
                    )}
                  />
                  <span
                    className={cn(
                      "text-xs font-semibold",
                      statusConfig.textColor,
                    )}
                  >
                    {statusConfig.label}
                  </span>
                </div>
              </div>

              {/* Passenger name */}
              <div className="text-right text-sm text-muted-foreground truncate">
                <p className="text-xs font-medium text-foreground/70">
                  {pasajeroName}
                </p>
              </div>
            </div>

            {/* Date and time */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-lg bg-secondary/40 border border-border/30">
              <div className="flex items-center gap-2 text-sm font-medium">
                <CalendarDays className="h-4 w-4 text-blue-400 shrink-0" />
                <span>
                  {format(pickupTime, "EEE, d MMM yyyy", { locale: es })}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm font-medium">
                <Clock className="h-4 w-4 text-cyan-400 shrink-0" />
                <span className="font-mono">{format(pickupTime, "HH:mm")}</span>
              </div>
            </div>

            {/* Route */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Ruta
              </p>
              <div className="relative">
                {/* Línea conectora */}
                <div className="absolute left-3 top-6 bottom-0 w-0.5 bg-linear-to-b from-emerald-500/50 to-blue-500/50" />

                {/* Pickup */}
                <div className="flex gap-4 pb-4">
                  <div className="relative shrink-0">
                    <div className="w-6 h-6 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-emerald-400" />
                    </div>
                  </div>
                  <div className="pt-1 flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground font-medium mb-1">
                      Origen
                    </p>
                    <p className="text-sm font-medium wrap-break-word">
                      {reserva.pickup.address.text}
                    </p>
                  </div>
                </div>

                {/* Destination */}
                <div className="flex gap-4">
                  <div className="relative shrink-0">
                    <div className="w-6 h-6 rounded-full bg-blue-500/20 border-2 border-blue-500 flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-blue-400" />
                    </div>
                  </div>
                  <div className="pt-1 flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground font-medium mb-1">
                      Destino
                    </p>
                    <p className="text-sm font-medium wrap-break-word">
                      {reserva.destination.address.text}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Booking Reference (solo para Advanced) */}
            {isReservaAdvanced(reserva) && reserva.bookingReference && (
              <div className="text-xs text-muted-foreground bg-secondary/30 px-3 py-2 rounded-lg border border-border/30">
                Referencia:{" "}
                <span className="font-mono font-semibold">
                  {reserva.bookingReference}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ===============================
// PAGINATION
// ===============================
function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  const pages = useMemo(() => {
    const items: (number | "ellipsis")[] = [];

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) items.push(i);
    } else {
      items.push(1);
      if (currentPage > 3) items.push("ellipsis");

      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      for (let i = start; i <= end; i++) items.push(i);

      if (currentPage < totalPages - 2) items.push("ellipsis");
      items.push(totalPages);
    }
    return items;
  }, [currentPage, totalPages]);

  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-1 mt-6">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      {pages.map((page, i) =>
        page === "ellipsis" ? (
          <span key={`ellipsis-${i}`} className="px-2 text-muted-foreground">
            ...
          </span>
        ) : (
          <Button
            key={page}
            variant={currentPage === page ? "secondary" : "ghost"}
            size="icon"
            className={cn(
              "h-8 w-8 text-sm",
              currentPage === page && "bg-secondary",
            )}
            onClick={() => onPageChange(page)}
          >
            {page}
          </Button>
        ),
      )}

      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

// ===============================
// LOADING SKELETON
// ===============================
function LoadingSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i} className="border border-border/50 bg-card/30">
          <CardContent className="p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-24 rounded-lg" />
                <Skeleton className="h-6 w-28 rounded-lg" />
              </div>
              <Skeleton className="h-6 w-32 rounded" />
            </div>
            <Skeleton className="h-16 w-full rounded-lg mb-4" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ===============================
// PAGE - VERSIÓN CON SECCIONES
// ===============================
export default function MisReservasPage() {
  const [authId, setAuthId] = useState<number | null>(null);
  const [filter, setFilter] = useState<
    "todas" | "pendiente" | "completada" | "cancelada"
  >("todas");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const user = getPasajeroInfo();
    setAuthId(user?.auth_id ?? null);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [filter]);

  const { data, isLoading } = useSWR<ApiResponse>(
    authId ? `/api/reservas?auth_id=${authId}` : null,
    fetcher,
    { refreshInterval: 30000 },
  );

  // Las reservas ya vienen ordenadas del backend
  // Advanced primero (por fecha ascendente), luego Archived (por fecha ascendente)
  const processedReservas = useMemo(() => {
    if (!data?.reservas) return [];
    return [...data.reservas];
  }, [data?.reservas]);

  const filteredReservas = useMemo(() => {
    if (filter === "todas") return processedReservas;

    return processedReservas.filter((r) => {
      const statusKey = getStatusKey(r);
      return statusKey === filter;
    });
  }, [processedReservas, filter]);

  // Separar por tipo para mostrar con títulos
  const advancedReservas = useMemo(
    () => filteredReservas.filter((r) => r.type === "advanced"),
    [filteredReservas],
  );

  const archivedReservas = useMemo(
    () => filteredReservas.filter((r) => r.type === "archived"),
    [filteredReservas],
  );

  const totalPages = Math.ceil(filteredReservas.length / ITEMS_PER_PAGE);
  const paginatedReservas = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredReservas.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredReservas, currentPage]);

  const stats = useMemo(() => {
    const reservas = processedReservas;
    return {
      pendientes: reservas.filter((r) => getStatusKey(r) === "pendiente")
        .length,
      completadas: reservas.filter((r) => getStatusKey(r) === "completada")
        .length,
      canceladas: reservas.filter((r) => getStatusKey(r) === "cancelada")
        .length,
      total: reservas.length,
    };
  }, [processedReservas]);

  return (
    <div className="min-h-screen bg-background">
      <div className="w-full max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-2"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">
                Mis Reservas
              </h1>
              <p className="text-sm text-muted-foreground mt-2">
                Gestiona y realiza seguimiento de tus servicios de transporte
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Actualización en vivo
            </div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        {/* {!isLoading && stats.total > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <StatCard
              value={stats.total}
              label="Total de viajes"
              icon={LayoutGrid}
              accentColor="bg-blue-500/20 text-blue-400"
              delay={0}
            />
            <StatCard
              value={stats.pendientes}
              label="Pendientes"
              icon={Hourglass}
              accentColor="bg-amber-500/20 text-amber-400"
              delay={0.05}
            />
            <StatCard
              value={stats.completadas}
              label="Completados"
              icon={CheckCircle2}
              accentColor="bg-emerald-500/20 text-emerald-400"
              delay={0.1}
            />
            <StatCard
              value={stats.canceladas}
              label="Cancelados"
              icon={AlertCircle}
              accentColor="bg-red-500/20 text-red-400"
              delay={0.15}
            />
          </motion.div>
        )} */}

        {/* Filter + List */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <Tabs
            value={filter}
            onValueChange={(v) =>
              setFilter(v as "todas" | "pendiente" | "completada" | "cancelada")
            }
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-4 mb-6">
              <TabsList className="bg-secondary/50 p-1 border border-border/30 flex items-center gap-1">
                {/* Label fijo */}
                <div className="flex items-center gap-2 px-3 mr-2">
                  <LayoutGrid className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium whitespace-nowrap">
                    Tus viajes
                  </span>

                  {!isLoading && (
                    <span className="text-xs text-muted-foreground bg-background/70 px-2 py-0.5 rounded-full font-medium">
                      {filteredReservas.length}
                    </span>
                  )}
                </div>

                <TabsTrigger value="todas" className="text-xs">
                  Todas
                </TabsTrigger>

                <TabsTrigger value="pendiente" className="text-xs">
                  Pendientes
                </TabsTrigger>

                <TabsTrigger value="completada" className="text-xs">
                  Completadas
                </TabsTrigger>

                <TabsTrigger value="cancelada" className="text-xs">
                  Canceladas
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value={filter} className="mt-0">
              {isLoading ? (
                <LoadingSkeleton />
              ) : paginatedReservas.length > 0 ? (
                <>
                  <AnimatePresence mode="popLayout">
                    <div>
                      {/* Mostrar sección de Advanced si hay */}
                      {advancedReservas.length > 0 && filter === "todas" && (
                        <>
                          <SectionTitle type="advanced" />
                          <div className="space-y-3 mb-8">
                            {advancedReservas
                              .slice(0, ITEMS_PER_PAGE)
                              .map((reserva, index) => (
                                <ReservaCard
                                  key={`${reserva.reservationId}-${index}`}
                                  reserva={reserva}
                                  index={index}
                                />
                              ))}
                          </div>
                        </>
                      )}

                      {/* Mostrar sección de Archived si hay */}
                      {archivedReservas.length > 0 && filter === "todas" && (
                        <>
                          <SectionTitle type="archived" />
                          <div className="space-y-3">
                            {archivedReservas
                              .slice(0, ITEMS_PER_PAGE)
                              .map((reserva, index) => (
                                <ReservaCard
                                  key={`${reserva.reservationId}-${index}`}
                                  reserva={reserva}
                                  index={index + advancedReservas.length}
                                />
                              ))}
                          </div>
                        </>
                      )}

                      {/* Mostrar filtros específicos sin secciones */}
                      {filter !== "todas" && (
                        <div className="space-y-3">
                          {paginatedReservas.map((reserva, index) => (
                            <ReservaCard
                              key={`${reserva.reservationId}-${index}`}
                              reserva={reserva}
                              index={index}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </AnimatePresence>

                  {filter !== "todas" && (
                    <>
                      <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={setCurrentPage}
                      />

                      <p className="text-center text-xs text-muted-foreground mt-4">
                        {(currentPage - 1) * ITEMS_PER_PAGE + 1} -{" "}
                        {Math.min(
                          currentPage * ITEMS_PER_PAGE,
                          filteredReservas.length,
                        )}{" "}
                        de {filteredReservas.length}
                      </p>
                    </>
                  )}
                </>
              ) : (
                <Empty className="py-16 border border-border/50 rounded-xl bg-card/30">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <CalendarCheck className="h-5 w-5" />
                    </EmptyMedia>
                    <EmptyTitle className="text-base">Sin reservas</EmptyTitle>
                    <EmptyDescription className="text-sm">
                      {filter === "todas"
                        ? "No tienes reservas registradas."
                        : `No hay reservas ${
                            filter === "pendiente"
                              ? "pendientes"
                              : filter === "completada"
                                ? "completadas"
                                : "canceladas"
                          }.`}
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>
    </div>
  );
}
