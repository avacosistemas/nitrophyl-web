import { Component, Inject, OnInit, OnDestroy } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { IStockPieza, IStockReserva } from '../../../models/stock.model';
import { StockService } from '../../../stock.service';
import { NotificationService } from 'app/shared/services/notification.service';
import { GenericModalComponent } from 'app/shared/components/modal/generic-modal.component';

export interface StockReservasModalData {
  pieza: IStockPieza;
}

@Component({
  selector: 'app-stock-reservas-modal',
  templateUrl: './stock-reservas-modal.component.html',
})
export class StockReservasModalComponent implements OnInit, OnDestroy {
  private _destroy$ = new Subject<void>();

  isLoading = true;
  eliminandoId: number | null = null;
  huboCambios = false;

  displayedColumns: string[] = ['cantidad', 'ordenFabricacion', 'lote', 'acciones'];
  dataSource = new MatTableDataSource<IStockReserva>([]);

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: StockReservasModalData,
    private _dialogRef: MatDialogRef<StockReservasModalComponent>,
    private _dialog: MatDialog,
    private _stockService: StockService,
    private _notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.cargarReservas();
  }

  ngOnDestroy(): void {
    this._destroy$.next();
    this._destroy$.complete();
  }

  cargarReservas(): void {
    this.isLoading = true;
    this._stockService
      .getReservasPieza(this.data.pieza.idPieza)
      .pipe(takeUntil(this._destroy$))
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          this.dataSource.data = res?.data || [];
        },
        error: () => {
          this.isLoading = false;
          this.dataSource.data = [];
          this._notificationService.showError('Error al cargar las reservas de la pieza.');
        },
      });
  }

  get totalReservadoGrilla(): number {
    return this.dataSource.data.reduce((acc, item) => acc + (Number(item.cantidad) || 0), 0);
  }

  eliminarReserva(reserva: IStockReserva): void {
    const confirmRef = this._dialog.open(GenericModalComponent, {
      width: '440px',
      autoFocus: false,
      data: {
        title: 'Eliminar Reserva',
        message: `¿Está seguro de que desea eliminar la reserva de <strong>${reserva.cantidad}</strong> unidades de la orden <strong>${reserva.ordenFabricacion}</strong> (Lote <strong>${reserva.lote}</strong>)?`,
        icon: 'exclamation',
        type: 'warning',
        showConfirmButton: true,
        confirmButtonText: 'Eliminar Reserva',
        showCloseButton: true,
        cancelButtonText: 'Cancelar',
      },
    });

    confirmRef.afterClosed().subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }

      this.eliminandoId = reserva.id;
      this._stockService
        .eliminarReserva(reserva.id)
        .pipe(takeUntil(this._destroy$))
        .subscribe({
          next: () => {
            this.eliminandoId = null;
            this.huboCambios = true;
            this.dataSource.data = this.dataSource.data.filter((r) => r.id !== reserva.id);
            this._notificationService.showSuccess('Reserva eliminada correctamente.');
          },
          error: (err) => {
            this.eliminandoId = null;
            this._notificationService.showError(
              err?.error?.error || err?.error?.message || 'No se pudo eliminar la reserva.'
            );
          },
        });
    });
  }

  cerrar(): void {
    this._dialogRef.close(this.huboCambios);
  }
}
