import { Router } from "express";
import { areasForPostcode } from "../lib/areas.ts";
import { stateForPostcode } from "../lib/postcodeState.ts";

export const areasRouter = Router();

// Sends every street in the postcode, so that the browser can match the
// person's street itself and this server never learns it.
areasRouter.get("/areas/:postcode", (req, res) => {
  const { postcode } = req.params;
  const state = stateForPostcode(postcode);
  if (!state) return res.status(400).json({ error: "Enter a valid 4-digit Australian postcode." });
  res.json({ postcode, state, ...areasForPostcode(postcode) });
});
