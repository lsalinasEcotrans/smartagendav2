"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Clock, Calendar, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const turnoOptions = [
  {
    id: "turno-h",
    title: "Turno H",
    description: "Reserva para turnos regulares diarios",
    icon: Clock,
    href: "/dashboard/solicitar-reserva/turno-h",
    accent: "from-blue-500/10 to-cyan-500/10",
  },
  {
    id: "turno-4x4",
    title: "Turno 4x4",
    description: "4 días de trabajo, 4 días de descanso",
    icon: Calendar,
    href: "/dashboard/solicitar-reserva/turno-4x4",
    accent: "from-emerald-500/10 to-teal-500/10",
  },
  // {
  //   id: "turno-7x7",
  //   title: "Turno 7x7",
  //   description: "7 días de trabajo, 7 días de descanso",
  //   icon: Calendar,
  //   href: "/dashboard/solicitar-reserva/turno-7x7",
  //   accent: "from-amber-500/10 to-orange-500/10",
  // },
];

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

export default function SolicitarReservaPage() {
  const router = useRouter();

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8"
    >
      {/* Header */}
      <motion.div
        variants={itemVariants}
        className="text-center max-w-2xl mx-auto"
      >
        <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight">
          Solicitar Reserva
        </h1>
        <p className="text-muted-foreground mt-2">
          Selecciona el tipo de turno para continuar con tu reserva
        </p>
      </motion.div>

      {/* Turno Cards */}
      <div className="grid gap-4 md:gap-6 max-w-4xl mx-auto">
        {turnoOptions.map((turno) => (
          <motion.div key={turno.id} variants={itemVariants}>
            <Card
              className={cn(
                "group cursor-pointer transition-all duration-300",
                "hover:border-muted-foreground/30 hover:shadow-lg hover:shadow-background/50",
                "active:scale-[0.99]",
              )}
              onClick={() => router.push(turno.href)}
            >
              <CardContent className="p-0">
                <div className="flex items-center gap-4 lg:gap-6 p-4 lg:p-6">
                  {/* Icon */}
                  <div
                    className={cn(
                      "flex items-center justify-center w-14 h-14 lg:w-16 lg:h-16 rounded-xl",
                      "bg-linear-to-br",
                      turno.accent,
                    )}
                  >
                    <turno.icon className="h-6 w-6 lg:h-7 lg:w-7 text-foreground" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg lg:text-xl font-semibold">
                      {turno.title}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {turno.description}
                    </p>
                  </div>

                  {/* Arrow */}
                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-secondary group-hover:bg-accent transition-colors">
                    <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
