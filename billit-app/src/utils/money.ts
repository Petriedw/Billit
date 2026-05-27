export const formatRand = (value: number) => `R${value.toFixed(2)}`;

export const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
