import * as auth from '../services/auth.service.js';
import { obtenerPublico } from '../services/usuarios.service.js';

const agente = (req) => req.get('user-agent');

export const registro = async (req, res) => res.status(201).json(await auth.registrar(req.datos.body, agente(req)));
export const login = async (req, res) => res.json(await auth.iniciarSesion(req.datos.body, agente(req)));
export const refresh = async (req, res) => res.json(await auth.renovar(req.datos.body.refreshToken, agente(req)));

export async function logout(req, res) {
  await auth.cerrarSesion(req.datos.body.refreshToken);
  res.status(204).end();
}

export async function logoutTodas(req, res) {
  await auth.cerrarTodas(req.usuario.id);
  res.status(204).end();
}

export const me = async (req, res) => res.json({ usuario: await obtenerPublico(req.usuario.id) });

export const cambiarClave = async (req, res) =>
  res.json(await auth.cambiarClave(req.usuario.id, req.datos.body, agente(req)));
