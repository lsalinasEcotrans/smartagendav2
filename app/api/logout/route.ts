// app/api/logout/route.ts
import { NextResponse } from "next/server";

export async function POST() {
  const res = NextResponse.json({ ok: true });

  // Borrar cookie de sesión
  res.cookies.set({
    name: "pasajero_session",
    value: "",
    httpOnly: true,
    path: "/",
    expires: new Date(0), // fuerza expiración
  });

  return res;
}
