import { createActionTicket } from "./createActionTicket.ts";
import { getDateTime } from "./dateTime.ts";
import { fetchServiceHealth } from "./fetchServiceHealth.ts";
import { searchPastIncidents } from "./searchPastIncidents.ts";

export const tools = {
  getDateTime,
  fetchServiceHealth,
  createActionTicket,
  searchPastIncidents,
};
