import knexLib from 'knex';
import config from '../../knexfile.js';
import { env } from '../config/env.js';

export const db = knexLib(config[env.NODE_ENV]);
