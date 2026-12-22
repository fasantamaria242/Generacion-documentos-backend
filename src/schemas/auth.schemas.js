import { z } from 'zod';

const textoOpcional = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v === '' ? undefined : v));

export const correo = z.string().trim().toLowerCase().pipe(z.email('Correo inválido').max(254));

// bcrypt solo usa los primeros 72 bytes, por eso el máximo.
export const claveNueva = z
  .string()
  .min(8, 'La clave debe tener al menos 8 caracteres')
  .max(72, 'La clave no puede superar 72 caracteres')
  .regex(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/, 'La clave debe incluir al menos una letra')
  .regex(/\d/, 'La clave debe incluir al menos un número');

export const datosPerfil = {
  nombre: z.string().trim().min(2, 'Nombre muy corto').max(120),
  telefono: textoOpcional(30),
  profesion: textoOpcional(120),
  institucion: textoOpcional(160),
};

// Al crear la cuenta solo se pide nombre, correo y clave.
// Teléfono, profesión e institución se pueden completar después en el perfil (PATCH /api/usuarios/me).
export const esquemaRegistro = z.object({
  nombre: datosPerfil.nombre,
  correo,
  clave: claveNueva,
});

export const esquemaLogin = z.object({
  correo,
  clave: z.string().min(1, 'Ingrese la clave').max(200),
});

export const esquemaRefresh = z.object({
  refreshToken: z.string().min(20).max(200),
});

export const esquemaCambioClave = z.object({
  claveActual: z.string().min(1).max(200),
  claveNueva,
});
