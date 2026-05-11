import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const auth_id = searchParams.get("auth_id");
  const tipo_turno = searchParams.get("tipo_turno");

  if (!auth_id || !tipo_turno) {
    return NextResponse.json(
      { message: "Parámetros inválidos" },
      { status: 400 },
    );
  }

  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/tmp-reservas/verificar?auth_id=${auth_id}`,
    { cache: "no-store" },
  );

  const data = await res.json();

  if (!res.ok) {
    return NextResponse.json(
      { message: "Error al verificar" },
      { status: 500 },
    );
  }

  return NextResponse.json(data);
}
