"use client";

import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Power } from "lucide-react";

export function LogoutDialog() {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      const res = await fetch("/api/logout", { method: "POST" });
      const data = await res.json();

      if (data.ok) {
        // Limpiar storage
        localStorage.removeItem("pasajero_info"); // más seguro que clear total
        sessionStorage.clear();

        // Redirigir al login
        router.replace("/");
        router.refresh();
      }
    } catch (error) {
      console.error("Error al cerrar sesión", error);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="w-full flex gap-2">
          <Power size={18} />
          Cerrar sesión
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Cerrar sesión?</DialogTitle>
          <DialogDescription>
            ¿Estás seguro que deseas cerrar tu sesión actual?
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-end gap-2 mt-4">
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>

          <Button variant="destructive" onClick={handleLogout}>
            Cerrar sesión
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
