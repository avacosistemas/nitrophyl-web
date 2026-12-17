import { Component, Inject, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { LotService } from 'app/modules/abm/abm-lots/lot.service';
import { StockService } from '../../../stock.service';
import { IStockLoteDisponible } from '../../../models/stock.model';

export type StockMovementDirection = 'INGRESO' | 'EGRESO';

interface StockMovementDialogData {
  direction: StockMovementDirection;
  pieza: {
    idPieza: number;
    idFormula: number;
    codigo: string;
    denominacion: string;
    stockFisico: number;
    stockReservado: number;
  };
}

interface StockMovementOriginOption {
  value: string;
  label: string;
}

@Component({
  selector: 'app-stock-movimiento-modal',
  templateUrl: './stock-movimiento-modal.component.html',
})
export class StockMovimientoModalComponent implements OnInit {
  form!: FormGroup;
  originOptions: StockMovementOriginOption[] = [];
  lotes: { id: number; nroLote: string }[] = [];
  lotesLoading = false;
  lotesError = '';
  stockLoading = false;
  stockError = '';
  lotesDisponibles: IStockLoteDisponible[] = [];

  constructor(
    private _fb: FormBuilder,
    private _lotService: LotService,
    private _stockService: StockService,
    public dialogRef: MatDialogRef<StockMovimientoModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: StockMovementDialogData
  ) {}

  ngOnInit(): void {
    this.originOptions = this.data.direction === 'INGRESO'
      ? [
          { value: 'INGRESO_MANUAL', label: 'Ingreso manual' },
          { value: 'DEVOLUCION_CLIENTE', label: 'Devolución de cliente' },
        ]
      : [{ value: 'AJUSTE', label: 'Ajuste manual' }];

    this.form = this._fb.group({
      cantidad: [null, this.isIngreso ? [Validators.required, Validators.min(1), Validators.pattern(/^[1-9]\d*$/)] : []],
      origen: [this.originOptions[0].value, Validators.required],
      motivo: ['', [Validators.required, Validators.maxLength(255)]],
      idLotesOrigen: [[]],
      asignaciones: this._fb.array([]),
    });

    if (this.isIngreso) this.cargarLotesCompatibles();
    else this.cargarStockPorLote();
  }

  get asignaciones(): FormArray {
    return this.form.get('asignaciones') as FormArray;
  }

  get totalDisponible(): number {
    return this.lotesDisponibles.reduce((total, lote) => total + Math.max(0, lote.stockDisponible || 0), 0);
  }

  get totalAsignado(): number {
    return this.asignaciones.value.reduce((total: number, cantidad: number) => total + (Number(cantidad) || 0), 0);
  }

  get egresoValido(): boolean {
    return !this.stockLoading && !this.stockError && this.totalAsignado > 0
      && this.totalAsignado <= this.totalDisponible && this.asignaciones.valid;
  }

  private cargarStockPorLote(): void {
    this.stockLoading = true;
    this._stockService.getStockPieza(this.data.pieza.idPieza).subscribe({
      next: response => {
        this.lotesDisponibles = (response?.data?.grupos || []).map(lote => ({
          ...lote,
          stockFisico: Number(lote.stockFisico) || 0,
          stockReservado: Number(lote.stockReservado) || 0,
          stockDisponible: Math.max(0, Number(lote.stockDisponible) || 0),
        }));
        this.lotesDisponibles.forEach(lote => {
          this.asignaciones.push(this._fb.control(0, [
            Validators.min(0),
            Validators.max(lote.stockDisponible),
            Validators.pattern(/^(0|[1-9]\d*)$/),
          ]));
        });
        if (this.totalDisponible <= 0) this.stockError = 'No hay stock disponible para descontar.';
        this.stockLoading = false;
      },
      error: () => {
        this.stockError = 'No se pudo cargar el stock disponible por lote.';
        this.stockLoading = false;
      },
    });
  }

  private cargarLotesCompatibles(): void {
    const idFormula = Number(this.data.pieza.idFormula);
    const tieneFormula = Number.isFinite(idFormula) && idFormula > 0;
    if (!tieneFormula) {
      this.lotesError = 'No se recibió el id de fórmula de la pieza. Actualice el backend para habilitar la búsqueda de lotes.';
      return;
    }

    this.lotesLoading = true;
    this._lotService.getLotesByFormula(idFormula).subscribe({
      next: response => {
        this.lotes = (response?.data || [])
          .map(lote => ({ id: Number(lote.codigo), nroLote: lote.nombre }))
          .filter(lote => Number.isFinite(lote.id));
        this.lotesLoading = false;
        if (this.lotes.length === 0) {
          this.lotesError = 'No hay lotes aprobados compatibles con la fórmula de esta pieza.';
        }
      },
      error: () => {
        this.lotesLoading = false;
        this.lotesError = 'No se pudieron cargar los lotes compatibles.';
      },
    });
  }

  get isIngreso(): boolean {
    return this.data.direction === 'INGRESO';
  }

  get title(): string {
    return this.isIngreso ? 'Ingresar stock' : 'Descontar stock';
  }

  get motivoLabel(): string {
    return this.isIngreso ? 'Motivo del ingreso' : 'Motivo del egreso';
  }

  confirmar(): void {
    if (this.form.invalid || (this.isEgreso && !this.egresoValido)) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const motivo = value.motivo.trim();
    if (!motivo) {
      this.form.get('motivo')?.setErrors({ required: true });
      this.form.get('motivo')?.markAsTouched();
      return;
    }
    this.dialogRef.close({
      direction: this.data.direction,
      cantidad: this.isEgreso ? this.totalAsignado : Number(value.cantidad),
      origen: value.origen,
      motivo,
      idPieza: this.data.pieza.idPieza,
      idLotesOrigen: value.idLotesOrigen || [],
      asignaciones: this.isEgreso
        ? this.lotesDisponibles.map((lote, index) => ({
            idPiezaStockLote: lote.id,
            cantidad: Number(this.asignaciones.at(index).value) || 0,
          })).filter(asignacion => asignacion.cantidad > 0)
        : [],
    });
  }

  get isEgreso(): boolean {
    return this.data.direction === 'EGRESO';
  }

  cancelar(): void {
    this.dialogRef.close();
  }
}
