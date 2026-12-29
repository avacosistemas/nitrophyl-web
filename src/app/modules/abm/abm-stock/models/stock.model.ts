export interface IStockPieza {
  fechaActualizacion: string;
  id: number;
  codigo: string;
  denominacion: string;
  tipo: string;
  material: string;
  formula: string;
  idPieza: number;
  idFormula: number;
  stockFisico: number;
  stockReservado: number;
}

export interface IStockPiezaResponse {
  status: string;
  data: {
    list: IStockPieza[];
    totalReg: number;
    pageSize: number | null;
    page: number | null;
  };
}

export interface IStockMovimiento {
  id: number;
  piezaNombre: string;
  formula: string;
  cantidad: number;
  fecha: string;
  observacion: string;
  origen: string;
  direccion: 'INGRESO' | 'EGRESO';
}

export interface IStockMovimientoResponse {
  status: string;
  data: {
    list: IStockMovimiento[];
    totalReg: number;
    pageSize: number | null;
    page: number | null;
  };
}

export interface IStockPiezaResumenResponse {
  status: string;
  data: {
    idPieza: number;
    stockFisico: number;
    stockReservado: number;
    stockDisponible: number;
    grupos: IStockLoteDisponible[];
  };
}

export interface IStockLoteDisponible {
  id: number;
  firmaLotes: string;
  stockFisico: number;
  stockReservado: number;
  stockDisponible: number;
}

export interface IStockReserva {
  id: number;
  cantidad: number;
  ordenFabricacion: string;
  lote: string;
}

export interface IStockReservasResponse {
  status: string;
  data: IStockReserva[];
}
