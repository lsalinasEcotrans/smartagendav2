import { NextRequest, NextResponse } from "next/server";

const API_BASE =
  "https://ecotrans-pasajero-370980788525.europe-west1.run.app/mis-reservas";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const authId = searchParams.get("auth_id");

  if (!authId) {
    return NextResponse.json(
      { ok: false, error: "auth_id requerido" },
      { status: 400 },
    );
  }

  try {
    const res = await fetch(`${API_BASE}/${authId}`, {
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: `API externa respondió ${res.status}` },
        { status: res.status },
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error desconocido";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
