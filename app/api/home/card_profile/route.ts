import { NextResponse } from "next/server";

interface Pasajero {
  id_info: number;
  auth_id: number;
  rut: string;
  grupo_numero: number;
  nombre: string;
  contacto: string;
  rol: string;
  centro_costo?: string | null;
  direccion_origen?: string | null;
  latitud_origen?: number | null;
  longitud_origen?: number | null;
  hora_programada?: number | null;
  direccion_destino?: string | null;
  latitud_destino?: number | null;
  longitud_destino?: number | null;
  created_at: string;
  updated_at: string;
}

let lastData: Pasajero | null = null;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const auth_id = searchParams.get("auth_id");

    if (!auth_id) {
      return NextResponse.json(
        { error: "No se proporcionó auth_id" },
        { status: 400 },
      );
    }

    const res = await fetch(
      `https://ecotrans-pasajero-370980788525.europe-west1.run.app/pasajeros/auth/${auth_id}`,
    );
    const data: Pasajero[] = await res.json();

    if (!Array.isArray(data) || data.length === 0) {
      return NextResponse.json(
        { error: "No se encontró información del pasajero" },
        { status: 404 },
      );
    }

    const pasajero = data[0];

    const hasChanged = JSON.stringify(pasajero) !== JSON.stringify(lastData);
    if (hasChanged) lastData = pasajero;

    return NextResponse.json({
      info: pasajero,
      changed: hasChanged,
    });
  } catch (e) {
    console.error("Error en API pasajero card:", e);
    return NextResponse.json(
      { error: "Error al obtener información del pasajero" },
      { status: 500 },
    );
  }
}
