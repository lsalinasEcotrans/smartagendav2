import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = await req.json();

  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/pasajeros/login`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );

  const data = await res.json();

  // ── Credenciales incorrectas (401 real de la API) ──────────────────────
  if (!res.ok) {
    return NextResponse.json(
      { message: data.detail || "Credenciales incorrectas" },
      { status: 401 },
    );
  }

  // ── Estados especiales: siempre devolver code al frontend ──────────────
  // Estado 1 → pendiente activación
  // Estado 3 → bloqueado
  // Estado 4 → ya no pertenece a empresa
  // Estado 5 → vacaciones
  if (!data.ok || data.code !== 2) {
    return NextResponse.json(
      { code: data.code, message: data.mensaje },
      { status: 200 }, // ← 200 para que res.ok sea true en el frontend
    );
  }

  // ── Estado 2: login OK ─────────────────────────────────────────────────
  const response = NextResponse.json({
    ok: true,
    code: 2,
    info: data.info,
  });

  response.cookies.set({
    name: "pasajero_session",
    value: JSON.stringify({
      id: data.auth.id,
      rut: data.auth.rut,
    }),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",

    // 90 días
    maxAge: 60 * 60 * 24 * 90,
  });

  return response;
}
