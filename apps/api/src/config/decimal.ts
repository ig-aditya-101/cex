import DecimalJs from "decimal.js";

// Multiplying two Decimal(36, 18) values can require 72 significant digits.
export const Decimal = DecimalJs.clone({ precision: 72 });
export type Decimal = DecimalJs;
