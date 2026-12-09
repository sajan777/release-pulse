import { Router } from "express";
import { getServices } from "../controller/serviceController.ts";

const router = Router();

router.get("/", getServices);

export default router;
