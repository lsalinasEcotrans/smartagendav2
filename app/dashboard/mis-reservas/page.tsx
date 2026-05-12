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
  LayoutGrid,
  AlertCircle,
  Zap,
  Hourglass,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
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
// TYPES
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
// TITULO DE SECCION
// ===============================
function SectionTitle({ type }: { type: "advanced" | "archived" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mt-6 mb-4 pt-4 border-t border-border/30 first:mt-0 first:pt-0 first:border-t-0"
    >
      <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
        <div
          className={cn(
            "flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg shrink-0",
            type === "advanced" ? "bg-amber-500/20" : "bg-slate-500/20",
          )}
        >
          {type === "advanced" ? (
            <Hourglass className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-400" />
          )}
        </div>
        <h3 className="text-base sm:text-lg font-semibold">
          {type === "advanced" ? "Próximas Reservas" : "Historial de Viajes"}
        </h3>
        <span
          className={cn(
            "text-[10px] sm:text-xs px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full font-medium ml-auto",
            type === "advanced"
              ? "bg-emerald-400/20  dark:text-emerald-700 border border-emerald-500/30"
              : "bg-secondary text-muted-foreground border border-border/50",
          )}
        >
          {type === "advanced" ? "ReservasActivas" : "Historial"}
        </span>
      </div>
      <p className="text-xs sm:text-sm text-muted-foreground mt-1 ml-9 sm:ml-11">
        {type === "advanced"
          ? "Reservas pendientes de realizarse"
          : "Viajes completados o cancelados"}
      </p>
    </motion.div>
  );
}

// ===============================
// RESERVA CARD - RESPONSIVE
// ===============================
function ReservaCard({ reserva, index }: { reserva: Reserva; index: number }) {
  const statusConfig = getStatusConfig(reserva);

  const pickupTime = new Date(reserva.pickupDueTime);
  const isToday = new Date().toDateString() === pickupTime.toDateString();
  const isUpcoming = pickupTime > new Date() && isReservaAdvanced(reserva);

  const pasajeroName = reserva.name.split("/")[0]?.trim() || "Pasajero";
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
            <div className="absolute top-0 right-0 px-2 py-1 sm:px-3 sm:py-1.5 bg-amber-500/20 border-l border-b border-amber-500/50 rounded-bl-lg">
              <span className="text-[10px] sm:text-xs font-semibold text-amber-300">
                Hoy
              </span>
            </div>
          )}

          <div className="p-3 sm:p-4 lg:p-5 space-y-3 sm:space-y-4">
            {/* Header - Mobile first layout */}
            <div className="space-y-2 sm:space-y-0 sm:flex sm:items-start sm:justify-between sm:gap-4">
              {/* Left side - ID and badges */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Reservation ID */}
                <div className="flex items-center gap-1.5 px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg bg-secondary/70 border border-border/50">
                  <Hash className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground shrink-0" />
                  <span className="text-xs sm:text-sm font-mono font-semibold">
                    {reservationId}
                  </span>
                </div>

                {/* Status indicator */}
                <div
                  className={cn(
                    "flex items-center gap-1.5 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg",
                    statusConfig.bgColor,
                  )}
                >
                  <span
                    className={cn(
                      "w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full",
                      statusConfig.dotColor,
                    )}
                  />
                  <span
                    className={cn(
                      "text-[10px] sm:text-xs font-semibold",
                      statusConfig.textColor,
                    )}
                  >
                    {statusConfig.label}
                  </span>
                </div>
              </div>

              {/* Passenger name - Right on desktop, below on mobile */}
              <div className="text-xs sm:text-sm text-muted-foreground">
                <p className="font-medium text-foreground/70"></p>
              </div>
            </div>

            {/* Date and time - Responsive grid */}
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-row sm:items-center sm:gap-4 p-2.5 sm:p-3 lg:p-4 rounded-lg bg-secondary/40 border border-border/30">
              <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium">
                <CalendarDays className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-400 shrink-0" />
                <span className="truncate">
                  {format(pickupTime, "EEE, d MMM", { locale: es })}
                </span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium">
                <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-cyan-400 shrink-0" />
                <span className="font-mono">{format(pickupTime, "HH:mm")}</span>
              </div>
            </div>

            {/* Route - Compact on mobile */}
            <div className="space-y-2">
              <p className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Ruta
              </p>
              <div className="relative">
                {/* Línea conectora */}
                <div className="absolute left-2.5 sm:left-3 top-5 sm:top-6 bottom-0 w-0.5 bg-linear-to-b from-emerald-500/50 to-blue-500/50" />

                {/* Pickup */}
                <div className="flex gap-3 sm:gap-4 pb-3 sm:pb-4">
                  <div className="relative shrink-0">
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400" />
                    </div>
                  </div>
                  <div className="pt-0.5 flex-1 min-w-0">
                    <p className="text-[10px] sm:text-xs text-muted-foreground font-medium mb-0.5">
                      Origen
                    </p>
                    <p className="text-xs sm:text-sm font-medium wrap-break-word">
                      {reserva.pickup.address.text}
                    </p>
                  </div>
                </div>

                {/* Destination */}
                <div className="flex gap-3 sm:gap-4">
                  <div className="relative shrink-0">
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-blue-500/20 border-2 border-blue-500 flex items-center justify-center">
                      <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-blue-400" />
                    </div>
                  </div>
                  <div className="pt-0.5 flex-1 min-w-0">
                    <p className="text-[10px] sm:text-xs text-muted-foreground font-medium mb-0.5">
                      Destino
                    </p>
                    <p className="text-xs sm:text-sm font-medium wrap-break-word">
                      {reserva.destination.address.text}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Booking Reference */}
            {isReservaAdvanced(reserva) && reserva.bookingReference && (
              <div className="text-[10px] sm:text-xs text-muted-foreground bg-secondary/30 px-2 py-1.5 sm:px-3 sm:py-2 rounded-lg border border-border/30">
                Ref:{" "}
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

    if (totalPages <= 5) {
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
    <div className="flex items-center justify-center gap-0.5 sm:gap-1 mt-4 sm:mt-6">
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 sm:h-8 sm:w-8"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
      >
        <ChevronLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
      </Button>

      {pages.map((page, i) =>
        page === "ellipsis" ? (
          <span
            key={`ellipsis-${i}`}
            className="px-1.5 sm:px-2 text-muted-foreground text-sm"
          >
            ...
          </span>
        ) : (
          <Button
            key={page}
            variant={currentPage === page ? "secondary" : "ghost"}
            size="icon"
            className={cn(
              "h-7 w-7 sm:h-8 sm:w-8 text-xs sm:text-sm",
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
        className="h-7 w-7 sm:h-8 sm:w-8"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
      >
        <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
          <CardContent className="p-3 sm:p-4 lg:p-5">
            <div className="flex flex-wrap items-center gap-2 mb-3 sm:mb-4">
              <Skeleton className="h-6 w-16 sm:h-8 sm:w-24 rounded-lg" />
              <Skeleton className="h-5 w-20 sm:h-6 sm:w-28 rounded-lg" />
            </div>
            <Skeleton className="h-12 sm:h-14 lg:h-16 w-full rounded-lg mb-3 sm:mb-4" />
            <Skeleton className="h-20 sm:h-24 w-full rounded-lg" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ===============================
// PAGE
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

  return (
    <div className="min-h-screen bg-background">
      <div className="w-full max-w-4xl mx-auto py-4 sm:py-6 lg:py-8 px-3 sm:px-4 lg:px-6 space-y-4 sm:space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-1"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-semibold tracking-tight">
                Mis Reservas
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Gestiona tus servicios de transporte
              </p>
            </div>
            <div className="flex items-center gap-2 text-[10px] sm:text-xs text-muted-foreground">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-500 animate-pulse" />
              En vivo
            </div>
          </div>
        </motion.div>

        {/* Filter + List */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Tabs
            value={filter}
            onValueChange={(v) =>
              setFilter(v as "todas" | "pendiente" | "completada" | "cancelada")
            }
          >
            {/* Tabs - Scrollable on mobile */}
            <div className="mb-4 sm:mb-6">
              <TabsList className="w-full sm:w-auto bg-secondary/50 p-0.5 sm:p-1 border border-border/30 h-auto flex-wrap sm:flex-nowrap overflow-x-auto">
                <div className="hidden sm:flex items-center gap-2 px-2 sm:px-3">
                  <LayoutGrid className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                  <span className="text-xs sm:text-sm font-medium whitespace-nowrap">
                    Viajes
                  </span>
                  {!isLoading && (
                    <span className="text-[10px] sm:text-xs text-muted-foreground bg-background/70 px-1.5 sm:px-2 py-0.5 rounded-full font-medium">
                      {filteredReservas.length}
                    </span>
                  )}
                </div>

                <TabsTrigger
                  value="todas"
                  className="text-[10px] sm:text-xs px-2 sm:px-3 py-1.5 sm:py-2 flex-1 sm:flex-none"
                >
                  Todas
                  <span className="sm:hidden ml-1 text-muted-foreground">
                    ({filteredReservas.length})
                  </span>
                </TabsTrigger>

                <TabsTrigger
                  value="pendiente"
                  className="text-[10px] sm:text-xs px-2 sm:px-3 py-1.5 sm:py-2 flex-1 sm:flex-none"
                >
                  Pendientes
                </TabsTrigger>

                <TabsTrigger
                  value="completada"
                  className="text-[10px] sm:text-xs px-2 sm:px-3 py-1.5 sm:py-2 flex-1 sm:flex-none"
                >
                  Completadas
                </TabsTrigger>

                <TabsTrigger
                  value="cancelada"
                  className="text-[10px] sm:text-xs px-2 sm:px-3 py-1.5 sm:py-2 flex-1 sm:flex-none"
                >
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
                      {/* Advanced section */}
                      {advancedReservas.length > 0 && filter === "todas" && (
                        <>
                          <SectionTitle type="advanced" />
                          <div className="space-y-2 sm:space-y-3 mb-6">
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

                      {/* Archived section */}
                      {archivedReservas.length > 0 && filter === "todas" && (
                        <>
                          <SectionTitle type="archived" />
                          <div className="space-y-2 sm:space-y-3">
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

                      {/* Filtered view */}
                      {filter !== "todas" && (
                        <div className="space-y-2 sm:space-y-3">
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

                      <p className="text-center text-[10px] sm:text-xs text-muted-foreground mt-3 sm:mt-4">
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
                <Empty className="py-12 sm:py-16 border border-border/50 rounded-xl bg-card/30">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <CalendarCheck className="h-4 w-4 sm:h-5 sm:w-5" />
                    </EmptyMedia>
                    <EmptyTitle className="text-sm sm:text-base">
                      Sin reservas
                    </EmptyTitle>
                    <EmptyDescription className="text-xs sm:text-sm">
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
