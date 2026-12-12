import './style.css';
import { games, validateCatalog } from '../games/catalog.js';
import { renderCatalog } from './render.js';
const entries = validateCatalog(games);
renderCatalog(document.querySelector('#games'), entries);
