import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StockMovementsService } from '../services/stock-movements';

@Component({
  selector: 'app-stock-movements',
  imports: [FormsModule, DatePipe],
  templateUrl: './stock-movements.html',
  styleUrl: './stock-movements.scss',
})
export class StockMovements implements OnInit {

  movements: any[] = [];
  filteredMovements: any[] = [];
  selectedType = 'ALL';
  searchText = '';

  constructor(private service: StockMovementsService) {}

  ngOnInit(): void {
    this.loadMovements();
  }

  loadMovements(): void {
    this.service.getMovements().subscribe({
      next: data => {
        this.movements = data.results ?? data;
        this.filterMovements();
      },
      error: error => console.error(error)
    });
  }

  filterMovements(): void {
    this.filteredMovements = this.movements.filter(movement => {
      const matchesType =
        this.selectedType === 'ALL' ||
        movement.movement_type === this.selectedType;

      const search = this.searchText.toLowerCase();

      const matchesSearch =
        String(movement.inventory_batch).toLowerCase().includes(search) ||
        String(movement.id).includes(search);

      return matchesType && matchesSearch;
    });
  }
}