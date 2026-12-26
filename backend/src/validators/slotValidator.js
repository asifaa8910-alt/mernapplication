import { body } from "express-validator";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;

export const slotValidator = [
  body("date")
    .trim()
    .matches(ISO_DATE)
    .withMessage("Date must be in ISO format (YYYY-MM-DD)")
    .custom((value) => {
      const input = new Date(`${value}T00:00:00.000Z`);
      if (isNaN(input.getTime()) || input.toISOString().slice(0, 10) !== value) {
        throw new Error("Invalid calendar date");
      }
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      if (input < today) {
        throw new Error("Date cannot be in the past");
      }
      return true;
    }),
  body("time").trim().matches(HH_MM).withMessage("Time must be in HH:MM 24-hour format")
];