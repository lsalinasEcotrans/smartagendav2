"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Eye,
  EyeOff,
  Lock,
  User,
  KeyRound,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";
import { Logo } from "@/components/logo";

type AppState =
  | "login"
  | "activate"
  | "blocked"
  | "no_company"
  | "vacation"
  | "success";

const stateMessages: Record<string, string> = {
  blocked: "Tu usuario se encuentra bloqueado. Contacta a tu administrador.",
  no_company: "Tu usuario ya no pertenece a esta empresa.",
  vacation: "Tu usuario se encuentra en período de vacaciones.",
};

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

export default function LoginPage() {
  const router = useRouter();

  const [rut, setRut] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appState, setAppState] = useState<AppState>("login");
  const [rutForActivation, setRutForActivation] = useState("");

  useEffect(() => {
    const user = localStorage.getItem("pasajero_info");

    if (user) {
      router.replace("/dashboard");
    }
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rut, password }),
      });
      const data = await res.json();

      if (data.code === 1) {
        setRutForActivation(rut);
        setAppState("activate");
        return;
      }
      if (data.code === 3) {
        setAppState("blocked");
        return;
      }
      if (data.code === 4) {
        setAppState("no_company");
        return;
      }
      if (data.code === 5) {
        setAppState("vacation");
        return;
      }
      if (!res.ok) {
        setError(data.message || "Credenciales incorrectas");
        return;
      }

      localStorage.setItem("pasajero_info", JSON.stringify(data.info));
      router.push("/dashboard");
    } catch {
      setError("No se pudo conectar con el servidor");
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rut: rutForActivation,
          current_password: password,
          new_password: newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "No se pudo activar la cuenta");
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setAppState("success");
    } catch {
      setError("No se pudo conectar con el servidor");
    } finally {
      setLoading(false);
    }
  };

  const goBackToLogin = () => {
    setAppState("login");
    setError(null);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      {/* Background pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#3C4442_1px,transparent_1px),linear-gradient(to_bottom,#6C9E3C_1px,transparent_1px)] bg-size-[2rem_2rem] mask-[radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_110%)]" />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="relative w-full max-w-md"
      >
        <AnimatePresence mode="wait">
          {/* LOGIN */}
          {appState === "login" && (
            <motion.div
              key="login"
              variants={containerVariants}
              initial="hidden"
              animate="show"
              exit={{ opacity: 0, y: -20 }}
            >
              <Card className="border-border/50 shadow-2xl">
                <CardContent className="p-8 space-y-8">
                  {/* Header */}
                  <motion.div
                    variants={itemVariants}
                    className="text-center space-y-2"
                  >
                    <h1 className="font-ecotrans text-3xl font-semibold tracking-tight">
                      <Logo />
                    </h1>

                    <p className="text-muted-foreground">
                      Ingresa tus credenciales para continuar
                    </p>
                  </motion.div>

                  {/* Form */}
                  <form onSubmit={handleLogin} className="space-y-6">
                    <motion.div variants={itemVariants} className="space-y-2">
                      <Label htmlFor="rut">RUT</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="rut"
                          type="text"
                          placeholder="12345678K"
                          className="pl-10 h-12 bg-secondary/50"
                          value={rut}
                          onChange={(e) => setRut(e.target.value)}
                          required
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Ingrese su RUT sin puntos ni guion
                      </p>
                    </motion.div>

                    <motion.div variants={itemVariants} className="space-y-2">
                      <Label htmlFor="password">Contraseña</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          className="pl-10 pr-10 h-12 bg-secondary/50"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </motion.div>

                    <AnimatePresence>
                      {error && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="text-sm text-destructive font-medium"
                        >
                          {error}
                        </motion.p>
                      )}
                    </AnimatePresence>

                    <motion.div variants={itemVariants}>
                      <Button
                        type="submit"
                        className="w-full h-12 text-base"
                        disabled={loading}
                      >
                        {loading ? "Ingresando..." : "Ingresar"}
                      </Button>
                    </motion.div>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ACTIVATE */}
          {appState === "activate" && (
            <motion.div
              key="activate"
              variants={containerVariants}
              initial="hidden"
              animate="show"
              exit={{ opacity: 0, y: -20 }}
            >
              <Card className="border-border/50 shadow-2xl">
                <CardContent className="p-8 space-y-8">
                  <motion.div variants={itemVariants} className="space-y-2">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <KeyRound className="h-5 w-5 text-primary" />
                      </div>
                      <h1 className="text-2xl font-semibold">Activar cuenta</h1>
                    </div>
                    <p className="text-muted-foreground text-sm">
                      Para activar su cuenta, cambie la contraseña de inicio por
                      una personal.
                    </p>
                  </motion.div>

                  <form onSubmit={handleActivate} className="space-y-6">
                    <motion.div variants={itemVariants} className="space-y-2">
                      <Label htmlFor="new_password">Nueva contraseña</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="new_password"
                          type={showNew ? "text" : "password"}
                          placeholder="••••••••"
                          className="pl-10 pr-10 h-12 bg-secondary/50"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowNew(!showNew)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {showNew ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Mínimo 6 caracteres
                      </p>
                    </motion.div>

                    <motion.div variants={itemVariants} className="space-y-2">
                      <Label htmlFor="confirm_password">
                        Confirmar contraseña
                      </Label>
                      <div className="relative">
                        <CheckCircle2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="confirm_password"
                          type={showConfirm ? "text" : "password"}
                          placeholder="••••••••"
                          className="pl-10 pr-10 h-12 bg-secondary/50"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirm(!showConfirm)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {showConfirm ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </motion.div>

                    <AnimatePresence>
                      {error && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="text-sm text-destructive font-medium"
                        >
                          {error}
                        </motion.p>
                      )}
                    </AnimatePresence>

                    <motion.div variants={itemVariants} className="space-y-3">
                      <Button
                        type="submit"
                        className="w-full h-12"
                        disabled={loading}
                      >
                        {loading ? "Activando..." : "Activar cuenta"}
                      </Button>
                      <button
                        type="button"
                        onClick={goBackToLogin}
                        className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-2"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        Volver al inicio de sesión
                      </button>
                    </motion.div>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* SUCCESS */}
          {appState === "success" && (
            <motion.div
              key="success"
              variants={containerVariants}
              initial="hidden"
              animate="show"
              exit={{ opacity: 0, y: -20 }}
            >
              <Card className="border-border/50 shadow-2xl">
                <CardContent className="p-8 space-y-8 text-center">
                  <motion.div variants={itemVariants}>
                    <div className="mx-auto w-16 h-16 rounded-full bg-success/20 flex items-center justify-center mb-4">
                      <CheckCircle2 className="h-8 w-8 text-success" />
                    </div>
                    <h1 className="text-2xl font-semibold">
                      ¡Cuenta activada!
                    </h1>
                    <p className="text-muted-foreground mt-2">
                      Tu contraseña fue configurada correctamente. Ya puedes
                      iniciar sesión con tu nueva clave.
                    </p>
                  </motion.div>

                  <motion.div variants={itemVariants}>
                    <Button
                      className="w-full h-12"
                      onClick={() => {
                        setPassword("");
                        setAppState("login");
                      }}
                    >
                      Ir al inicio de sesión
                    </Button>
                  </motion.div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* INFO STATES */}
          {["blocked", "no_company", "vacation"].includes(appState) && (
            <motion.div
              key="info"
              variants={containerVariants}
              initial="hidden"
              animate="show"
              exit={{ opacity: 0, y: -20 }}
            >
              <Card className="border-border/50 shadow-2xl">
                <CardContent className="p-8 space-y-6 text-center">
                  <motion.div variants={itemVariants}>
                    <div className="mx-auto w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center mb-4">
                      <Lock className="h-8 w-8 text-destructive" />
                    </div>
                    <h1 className="text-2xl font-semibold">Acceso denegado</h1>
                    <p className="text-muted-foreground mt-2">
                      {stateMessages[appState]}
                    </p>
                  </motion.div>

                  <motion.div variants={itemVariants}>
                    <button
                      type="button"
                      onClick={goBackToLogin}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-2 mx-auto"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Volver al inicio de sesión
                    </button>
                  </motion.div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
