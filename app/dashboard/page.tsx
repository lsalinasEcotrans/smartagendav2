"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { motion } from "framer-motion";
import {
  MapPin,
  Building2,
  Users,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface PasajeroInfo {
  auth_id: string;
  grupo_numero: number;
  nombre: string;
  contacto: string;
  rol: string;
  turno: string;
}

interface ProfileResponse {
  info: {
    nombre: string;
    direccion_origen: string | null;
    direccion_destino: string | null;
  };
}

interface GroupPassenger {
  id_info: number;
  auth_id: string;
  grupo_numero: number;
  nombre: string;
  turno: string;
  estado: "iniciada" | "cancelada" | null;
  respondio: number | null;
}

interface GroupResponse {
  ok: boolean;
  grupo: number;
  total_pasajeros: number;
  respondieron: number;
  no_respondieron: number;
  data: GroupPassenger[];
}

const fetcher = async <T,>(url: string): Promise<T> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Error al obtener datos");
  return res.json();
};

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

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function HomePage() {
  const [pasajeroInfo, setPasajeroInfo] = useState<
    PasajeroInfo | null | undefined
  >(undefined);

  useEffect(() => {
    function cargarSesion() {
      try {
        const stored = localStorage.getItem("pasajero_info");
        setPasajeroInfo(stored ? JSON.parse(stored) : null);
      } catch {
        setPasajeroInfo(null);
      }
    }
    cargarSesion();
  }, []);

  const authId = pasajeroInfo?.auth_id;
  const grupoNumero = pasajeroInfo?.grupo_numero;

  const { data: profileData, isLoading: profileLoading } =
    useSWR<ProfileResponse>(
      authId ? `/api/home/card_profile?auth_id=${authId}` : null,
      fetcher,
      { revalidateOnFocus: false }
    );

  const { data: groupResponse, isLoading: groupLoading } =
    useSWR<GroupResponse>(
      grupoNumero
        ? `https://ecotrans-pasajero-370980788525.europe-west1.run.app/dataPassenger/turno-h/${grupoNumero}`
        : null,
      fetcher,
      { revalidateOnFocus: false }
    );

  if (pasajeroInfo === undefined) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-64" />
          <Skeleton className="h-64 lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (pasajeroInfo === null) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <p className="text-muted-foreground">No hay sesión activa</p>
      </div>
    );
  }

  const user = profileData?.info
    ? {
        name: profileData.info.nombre,
        homeAddress: profileData.info.direccion_origen || "No disponible",
        workAddress: profileData.info.direccion_destino || "No disponible",
      }
    : null;

  const members =
    groupResponse?.data?.map((member, index) => {
      let status: "validated" | "pending" | "absent" = "pending";

      if (member.estado === "iniciada") {
        status = "validated";
      } else if (member.estado === "cancelada") {
        status = "absent";
      } else if (!member.respondio || member.respondio === 0) {
        status = "pending";
      }

      return {
        id: member.auth_id.toString(),
        name: member.nombre,
        status,
        pickupOrder: index + 1,
      };
    }) ?? [];

  const getStatusIcon = (status: "validated" | "pending" | "absent") => {
    switch (status) {
      case "validated":
        return <CheckCircle2 className="h-4 w-4 text-success" />;
      case "pending":
        return <Clock className="h-4 w-4 text-warning" />;
      case "absent":
        return <XCircle className="h-4 w-4 text-destructive" />;
    }
  };

  const getStatusLabel = (status: "validated" | "pending" | "absent") => {
    switch (status) {
      case "validated":
        return "Confirmado";
      case "pending":
        return "Pendiente";
      case "absent":
        return "Cancelado";
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants}>
        <h1 className="text-2xl font-semibold tracking-tight">Inicio</h1>
        <p className="text-muted-foreground mt-1">
          Bienvenido a tu panel de reservas
        </p>
      </motion.div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Profile Card */}
        <motion.div variants={itemVariants}>
          <Card className="h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-medium text-muted-foreground">
                Mi Perfil
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {profileLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : user ? (
                <>
                  <div className="flex items-center gap-4">
                    <Avatar className="h-14 w-14">
                      <AvatarFallback className="bg-primary text-primary-foreground text-lg font-semibold">
                        {getInitials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold text-lg">{user.name}</p>
                      <Badge variant="secondary" className="mt-1">
                        Grupo {grupoNumero}
                      </Badge>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-secondary">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground uppercase tracking-wider">
                          Origen
                        </p>
                        <p className="text-sm font-medium truncate">
                          {user.homeAddress}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-secondary">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground uppercase tracking-wider">
                          Destino
                        </p>
                        <p className="text-sm font-medium truncate">
                          {user.workAddress}
                        </p>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-muted-foreground text-sm">
                  No se pudo cargar el perfil
                </p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Group Members Card */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Grupo {grupoNumero}
                  </div>
                </CardTitle>
                {groupResponse && (
                  <Badge variant="outline">
                    {groupResponse.respondieron} / {groupResponse.total_pasajeros}{" "}
                    respondieron
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {groupLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : members.length > 0 ? (
                <div className="space-y-2">
                  {members.map((member, index) => (
                    <motion.div
                      key={member.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={cn(
                        "flex items-center gap-4 p-3 rounded-lg transition-colors",
                        "bg-secondary/50 hover:bg-secondary"
                      )}
                    >
                      <div className="flex items-center justify-center w-6 h-6 rounded-full bg-muted text-xs font-medium">
                        {member.pickupOrder}
                      </div>
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-accent text-accent-foreground text-xs">
                          {getInitials(member.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {member.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(member.status)}
                        <span className="text-xs text-muted-foreground hidden sm:inline">
                          {getStatusLabel(member.status)}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-sm text-center py-8">
                  No hay miembros en el grupo
                </p>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
