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
  Sunrise,
  Sunset,
  MapPin,
  ArrowRight,
  LayoutGrid,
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
// TYPES
// ===============================
interface ReservaAPI {
  id: number;
  solicitante_auth_id: number;
  tipo_turno: "H" | "4x4" | "7x7";
  booking_id: number | null;
  fecha_servicio: string | null;
  jornada: "AM" | "PM" | null;
  direccion_origen: string;
  direccion_destino: string;
  hora_turno: string | null;
  estado_reserva: "confirmada" | "pendiente" | "cancelada";
}

interface ApiResponse {
  ok: boolean;
  auth_id: number;
  total: number;
  reservas: ReservaAPI[];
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
      <Card className="relative overflow-hidden border border-border/50 bg-card/50 backdrop-blur-sm">
        <CardContent className="p-5">
          <div className="flex items-center gap-4">
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-lg",
                accentColor,
              )}
            >
              <Icon className="h-5 w-5 text-foreground" />
            </div>
            <div>
              <p
                className={cn(
                  "text-2xl font-semibold tracking-tight tabular-nums",
                  accentColor.includes("emerald")
                    ? "text-emerald-400"
                    : accentColor.includes("amber")
                      ? "text-amber-400"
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
// RESERVA CARD
// ===============================
function ReservaCard({
  reserva,
  index,
}: {
  reserva: ReservaAPI;
  index: number;
}) {
  const statusConfig = {
    confirmada: {
      label: "Confirmada",
      dotColor: "bg-emerald-500/10",
      textColor: "text-emerald-400",
    },
    pendiente: {
      label: "Pendiente",
      dotColor: "bg-amber-500",
      textColor: "text-amber-400",
    },
    cancelada: {
      label: "Cancelada",
      dotColor: "bg-red-500",
      textColor: "text-red-400",
    },
  };

  const tipoConfig: Record<string, { label: string; bg: string }> = {
    H: { label: "Horario", bg: "bg-blue-500/20 text-blue-400" },
    "4x4": { label: "4x4", bg: "bg-cyan-500/20 text-cyan-400" },
    "7x7": { label: "7x7", bg: "bg-teal-500/20 text-teal-400" },
  };

  const status = statusConfig[reserva.estado_reserva] || statusConfig.pendiente;
  const tipo = tipoConfig[reserva.tipo_turno] || tipoConfig.H;
  const hasBooking = reserva.booking_id !== null;

  const formatHora = (hora: string | null) => {
    if (!hora) return null;
    const parts = hora.split(":");
    return `${parts[0]}:${parts[1]}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.03 }}
      layout
    >
      <Card className="group relative overflow-hidden border border-border/50 bg-card/30 backdrop-blur-sm hover:bg-card/50 hover:border-border transition-all duration-200">
        <CardContent className="p-0">
          {/* Main content */}
          <div className="p-5">
            {/* Header row */}
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                {/* Type badge */}
                <div
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-sm font-medium",
                    tipo.bg,
                  )}
                >
                  {reserva.tipo_turno}
                </div>

                {/* Booking ID */}
                <div className="flex items-center gap-2">
                  {hasBooking ? (
                    <span className="text-lg font-semibold tracking-tight flex items-center gap-1.5">
                      <Hash className="h-4 w-4 text-muted-foreground" />
                      {reserva.booking_id}
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      Sin booking
                    </span>
                  )}
                </div>

                {/* Status indicator */}
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full animate-pulse",
                      status.dotColor,
                    )}
                  />
                  <span className={cn("text-sm font-medium", status.textColor)}>
                    {status.label}
                  </span>
                </div>
              </div>

              {/* Metadata badges */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground bg-secondary/50 px-2 py-1 rounded font-mono">
                  ID: {reserva.id}
                </span>
                {reserva.jornada && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-xs px-2 py-1 rounded font-medium",
                      reserva.jornada === "AM"
                        ? "bg-amber-500/10 text-amber-400"
                        : "bg-indigo-500/10 text-indigo-400",
                    )}
                  >
                    {reserva.jornada === "AM" ? (
                      <Sunrise className="h-3 w-3" />
                    ) : (
                      <Sunset className="h-3 w-3" />
                    )}
                    {reserva.jornada}
                  </span>
                )}
              </div>
            </div>

            {/* Date and time */}
            {(reserva.fecha_servicio || reserva.hora_turno) && (
              <div className="flex items-center gap-4 mb-4 text-sm">
                {reserva.fecha_servicio && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <CalendarDays className="h-4 w-4" />
                    <span>
                      {format(
                        new Date(reserva.fecha_servicio + "T12:00:00"),
                        "EEE, d MMM yyyy",
                        { locale: es },
                      )}
                    </span>
                  </div>
                )}
                {reserva.hora_turno && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span className="font-mono">
                      {formatHora(reserva.hora_turno)}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Route */}
            <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20">
                  <MapPin className="h-3 w-3 text-emerald-400" />
                </div>
                <span className="text-sm truncate">
                  {reserva.direccion_origen}
                </span>
              </div>

              <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />

              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-500/20">
                  <MapPin className="h-3 w-3 text-blue-400" />
                </div>
                <span className="text-sm truncate">
                  {reserva.direccion_destino}
                </span>
              </div>
            </div>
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
                <Skeleton className="h-8 w-14 rounded-lg" />
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-20" />
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-6 w-16 rounded" />
                <Skeleton className="h-6 w-12 rounded" />
              </div>
            </div>
            <div className="flex items-center gap-4 mb-4">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-16" />
            </div>
            <Skeleton className="h-14 w-full rounded-lg" />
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
  const [filter, setFilter] = useState<"todas" | "confirmada" | "pendiente">(
    "todas",
  );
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
    return [...data.reservas].sort((a, b) => {
      if (a.booking_id === null && b.booking_id === null) return b.id - a.id;
      if (a.booking_id === null) return 1;
      if (b.booking_id === null) return -1;
      return b.booking_id - a.booking_id;
    });
  }, [data?.reservas]);

  const filteredReservas = useMemo(() => {
    if (filter === "todas") return processedReservas;
    return processedReservas.filter((r) => r.estado_reserva === filter);
  }, [processedReservas, filter]);

  const totalPages = Math.ceil(filteredReservas.length / ITEMS_PER_PAGE);
  const paginatedReservas = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredReservas.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredReservas, currentPage]);

  const stats = useMemo(() => {
    const reservas = processedReservas;
    return {
      confirmadas: reservas.filter((r) => r.estado_reserva === "confirmada")
        .length,
      pendientes: reservas.filter((r) => r.estado_reserva === "pendiente")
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
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Reservas</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Gestion y seguimiento de servicios de transporte
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Actualizacion en vivo
          </div>
        </motion.div>

        {/* Filter + List */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <Tabs
            value={filter}
            onValueChange={(v) =>
              setFilter(v as "todas" | "confirmada" | "pendiente")
            }
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <LayoutGrid className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Mis viajes</span>
                {!isLoading && (
                  <span className="text-xs text-muted-foreground bg-secondary/50 px-2 py-0.5 rounded">
                    {filteredReservas.length}
                  </span>
                )}
              </div>
              <TabsList className="bg-secondary/50 p-1">
                <TabsTrigger value="todas" className="text-xs">
                  Todas
                </TabsTrigger>
                <TabsTrigger value="confirmada" className="text-xs">
                  Confirmadas
                </TabsTrigger>
                <TabsTrigger value="pendiente" className="text-xs">
                  Pendientes
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value={filter} className="mt-0">
              {isLoading ? (
                <LoadingSkeleton />
              ) : paginatedReservas.length > 0 ? (
                <>
                  <AnimatePresence mode="popLayout">
                    <div className="space-y-3">
                      {paginatedReservas.map((reserva, index) => (
                        <ReservaCard
                          key={`${reserva.id}-${reserva.booking_id ?? "pending"}`}
                          reserva={reserva}
                          index={index}
                        />
                      ))}
                    </div>
                  </AnimatePresence>

                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                  />

                  <p className="text-center text-xs text-muted-foreground mt-3">
                    {(currentPage - 1) * ITEMS_PER_PAGE + 1} -{" "}
                    {Math.min(
                      currentPage * ITEMS_PER_PAGE,
                      filteredReservas.length,
                    )}{" "}
                    de {filteredReservas.length}
                  </p>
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
                        : `No hay reservas ${filter === "confirmada" ? "confirmadas" : "pendientes"}.`}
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
