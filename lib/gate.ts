import { createHmac } from "node:crypto";
export const gateToken = (password: string) => createHmac("sha256", "plainfield-gate-v1").update(password).digest("hex");
