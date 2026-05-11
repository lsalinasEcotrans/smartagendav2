"use client";

import { useState, useMemo, useEffect } from "react";
import { addDays, startOfWeek, format, nextFriday } from "date-fns";
import { es } from "date-fns/locale";
import useSWR from "swr";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Ban, ArrowRight, Bus } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

import { TurnoLoading } from "./components/turno-loading";
import { TurnoSuccess } from "./components/turno-success";
import { TurnoExisting } from "./components/turno-existing";
import { ShiftGrid, DIAS } from "./components/shift-grid";
import type { Turno, TurnoSeleccionado } from "./components/shift-grid";
import { ShiftSummary } from "./components/shift-summary";

interface VerificarResponse {
  existe: boolean;
}

const fetcher = async <T,>(url: string): Promise<T> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Error al verificar");
  return res.json();
};

const SESSION_KEY = "turnoH_recien_guardado";

export default function TurnoHHome() {
  // 🔒 MOUNT GUARD
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // 💾 PASAJERO DESDE LOCALSTORAGE
  const [pasajero, setPasajero] = useState<any>(null);

  useEffect(() => {
    const raw = localStorage.getItem("pasajero_info");
    if (!raw) return;

    try {
      setPasajero(JSON.parse(raw));
    } catch {}
  }, []);

  // 📅 FECHA (CLIENTE)
  const [viernesActual, setViernesActual] = useState("");

  useEffect(() => {
    setViernesActual(
      format(nextFriday(new Date()), "dd 'de' MMMM yyyy", { locale: es }),
    );
  }, []);

  const [turnosSeleccionados, setTurnosSeleccionados] = useState<
    TurnoSeleccionado[]
  >([]);
  const [noViaja, setNoViaja] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recienGuardado, setRecienGuardado] = useState(false);

  const authId = pasajero?.auth_id;

  const {
    data: verificarData,
    isLoading: verificando,
    mutate,
  } = useSWR<VerificarResponse>(
    mounted && authId
      ? `/api/turno/verificar?auth_id=${authId}&tipo_turno=H`
      : null,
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

  const lunesSemanaSiguiente = useMemo(
    () => addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), 7),
    [],
  );

  const fechasCalculadas = useMemo(() => {
    if (turnosSeleccionados.length === 0) return [];

    const porDia: Record<
      string,
      { dia: string; fecha: Date; turnos: Turno[] }
    > = {};

    for (const ts of turnosSeleccionados) {
      const diaInfo = DIAS.find((d) => d.key === ts.dia);
      if (!diaInfo) continue;

      if (!porDia[ts.dia]) {
        porDia[ts.dia] = {
          dia: diaInfo.fullLabel,
          fecha: addDays(lunesSemanaSiguiente, diaInfo.offset),
          turnos: [],
        };
      }

      porDia[ts.dia].turnos.push(ts.turno);
    }

    return DIAS.filter((d) => porDia[d.key]).map((d) => porDia[d.key]);
  }, [turnosSeleccionados, lunesSemanaSiguiente]);

  // 🔒 BLOQUEO HASTA MOUNT
  if (!mounted) return <TurnoLoading />;

  // ── States ─────────────────────────────────────────────
  if (verificando) return <TurnoLoading />;
  if (reservaExistente && recienGuardado)
    return <TurnoSuccess viernesActual={viernesActual} />;
  if (reservaExistente) return <TurnoExisting />;

  // ── Handlers ───────────────────────────────────────────
  const toggleTurno = (dia: string, turno: Turno) => {
    if (noViaja) return;

    const isSelected = turnosSeleccionados.some(
      (t) => t.dia === dia && t.turno === turno,
    );

    setTurnosSeleccionados((prev) =>
      isSelected
        ? prev.filter((t) => !(t.dia === dia && t.turno === turno))
        : [...prev, { dia, turno }],
    );
  };

  const confirmarNoViaja = () => {
    setNoViaja(true);
    setTurnosSeleccionados([]);
    setOpenDialog(false);
  };

  const cancelarNoViaja = () => setNoViaja(false);

  const handleGuardar = async () => {
    if (!pasajero?.auth_id || !pasajero?.grupo_numero) {
      toast.error("Sesion no valida");
      return;
    }

    let detalleJson;

    if (noViaja) {
      detalleJson = {
        modo: "no_viaja",
        semana: format(lunesSemanaSiguiente, "yyyy-MM-dd"),
        mensaje: "No viajara esta semana",
      };
    } else {
      if (fechasCalculadas.length === 0) {
        toast.error(
          "Debes seleccionar al menos un turno o indicar que no viajaras",
        );
        return;
      }

      detalleJson = {
        modo: "dias_seleccionados",
        dias: fechasCalculadas.map((f) => ({
          dia: f.dia,
          fecha: format(f.fecha, "yyyy-MM-dd"),
          turnos: f.turnos,
        })),
      };
    }

    const payload = {
      auth_id: pasajero.auth_id,
      grupo_numero: pasajero.grupo_numero,
      tipo_turno: "H",
      detalle_json: detalleJson,
      user_log: "usuario",
    };

    setLoading(true);

    const API_URL =
      process.env.NEXT_PUBLIC_API_URL_INSERT ||
      "https://ecotrans-pasajero-370980788525.europe-west1.run.app";

    const request = fetch(`${API_URL}/tmp-reservas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).then(async (res) => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Error al guardar turno");
      return data;
    });

    toast.promise(request, {
      loading: "Guardando turno...",
      success: () => {
        setLoading(false);
        sessionStorage.setItem(SESSION_KEY, "1");
        setRecienGuardado(true);
        mutate({ existe: true }, false);
        return "Turno guardado correctamente";
      },
      error: (err) => {
        setLoading(false);
        return err.message;
      },
    });
  };

  // ── UI ─────────────────────────────────────────────────
  const selectedCount = turnosSeleccionados.length;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary/10 p-2.5">
              <Bus className="size-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Turno H</h1>
              <p className="text-sm text-muted-foreground">
                Semana del{" "}
                {format(lunesSemanaSiguiente, "dd MMM", { locale: es })} -{" "}
                {format(addDays(lunesSemanaSiguiente, 4), "dd MMM yyyy", {
                  locale: es,
                })}
              </p>
            </div>
          </div>
        </div>

        {/* Two-column layout */}
        <div className="flex flex-col lg:flex-row gap-6 lg:items-start">
          {/* Left column - Shift selection */}
          <div className="flex-1 min-w-0 space-y-4">
            <Card className="border-0 shadow-lg overflow-hidden">
              <CardContent className="p-5 md:p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-foreground">
                    Selecciona tus turnos
                  </h2>
                  {selectedCount > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      {selectedCount} seleccionado{selectedCount > 1 ? "s" : ""}
                    </Badge>
                  )}
                </div>

                <ShiftGrid
                  turnosSeleccionados={turnosSeleccionados}
                  noViaja={noViaja}
                  onToggle={toggleTurno}
                />

                <Separator />

                {/* No travel toggle */}
                <div>
                  {!noViaja ? (
                    <button
                      type="button"
                      onClick={() => setOpenDialog(true)}
                      className="flex items-center gap-3 w-full rounded-xl border border-dashed border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                    >
                      <Ban className="size-4 shrink-0" />
                      <span className="font-medium">
                        No viajare esta semana
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={cancelarNoViaja}
                      className="flex items-center gap-3 w-full rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                    >
                      <ArrowRight className="size-4 shrink-0" />
                      <span className="font-medium">Cancelar decision</span>
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right column - Summary + Save */}
          <div className="lg:w-80 xl:w-96 lg:sticky lg:top-8 space-y-4">
            <ShiftSummary
              noViaja={noViaja}
              fechasCalculadas={fechasCalculadas}
            />

            {/* Save button */}
            <Button
              className="w-full h-12 text-base font-semibold rounded-xl shadow-lg shadow-primary/20 cursor-pointer"
              onClick={handleGuardar}
              disabled={loading}
              size="lg"
            >
              {loading ? "Guardando..." : "Confirmar turno"}
            </Button>
          </div>
        </div>
      </div>

      {/* Dialog */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto rounded-full bg-destructive/10 p-3 mb-2">
              <Ban className="size-6 text-destructive" />
            </div>
            <DialogTitle className="text-center">
              {"Confirmar que no viajaras?"}
            </DialogTitle>
            <DialogDescription className="text-center">
              Si confirmas que no viajaras esta semana, no seras considerado
              para ningun servicio de subida ni bajada.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              onClick={() => setOpenDialog(false)}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={confirmarNoViaja}
              className="flex-1"
            >
              Si, no viajare
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
