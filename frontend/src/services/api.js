import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// ── CLIENTES ──────────────────────────────────────────────
export const getClientes    = ()         => api.get('/clientes');
export const getClienteById = (id)       => api.get(`/clientes/${id}`);
export const createCliente  = (data)     => api.post('/clientes', data);
export const updateCliente  = (id, data) => api.put(`/clientes/${id}`, data);
export const deleteCliente  = (id)       => api.delete(`/clientes/${id}`);

// ── PRODUCTOS ─────────────────────────────────────────────
export const getProductos    = ()         => api.get('/productos');
export const getProductoById = (id)       => api.get(`/productos/${id}`);
export const createProducto  = (data)     => api.post('/productos', data);
export const updateProducto  = (id, data) => api.put(`/productos/${id}`, data);
export const deleteProducto  = (id)       => api.delete(`/productos/${id}`);

// ── VENTAS ────────────────────────────────────────────────
export const getVentas        = ()     => api.get('/ventas');
export const getVentaDetalle  = (id)   => api.get(`/ventas/${id}`);
export const createVenta      = (data) => api.post('/ventas', data);
