import type { Request, Response } from "express";
import { listAllServices } from "../db/serviceRepository.ts";

export async function getServices(_req: Request, res: Response) {
  const services = await listAllServices();
  res.json({ ok: true, services });
}
